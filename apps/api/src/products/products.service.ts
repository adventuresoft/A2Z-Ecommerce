import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReviewStatus, type Prisma } from '@prisma/client';
import fs from 'node:fs';
import { join } from 'node:path';
import { TagsService } from '../tags/tags.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  calculateSalePercentageFromPrice,
  calculateSalePriceFromPercentage,
  resolveEffectiveSalePrice,
} from './sale-pricing.util.js';
import type {
  CreateProductDto,
  CreateProductVariantDto,
  CuratedProductsDto,
  FacetAttributeDto,
  PaginatedProductResponseDto,
  PaginatedPublicProductResponseDto,
  PaginatedVariantResponseDto,
  ProductImageResponseDto,
  ProductQueryDto,
  ProductResponseDto,
  ProductVariantResponseDto,
  PublicProductBrandDto,
  PublicProductCategoryDto,
  PublicProductDetailDto,
  PublicProductQueryDto,
  PublicProductSummaryDto,
  ReorderProductImagesDto,
  SearchSuggestionsDto,
  UpdateProductDto,
  UpdateProductImageDto,
  UpdateProductVariantDto,
  VariantQueryDto,
} from './dto/index.js';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tagsService: TagsService,
  ) { }

  private normalizeVariantSaleInput(
    sku: string,
    regularPrice: number,
    input: {
      salePrice?: number | null;
      salePercentage?: number | null;
      saleStartAt?: string | Date | null;
      saleEndAt?: string | Date | null;
    },
  ): {
    salePrice: number | null;
    salePercentage: number | null;
    saleStartAt: Date | null;
    saleEndAt: Date | null;
  } {
    const startAt = input.saleStartAt ? new Date(input.saleStartAt) : null;
    const endAt = input.saleEndAt ? new Date(input.saleEndAt) : null;

    if (startAt && Number.isNaN(startAt.getTime())) {
      throw new BadRequestException(`Invalid saleStartAt date for SKU '${sku}'`);
    }
    if (endAt && Number.isNaN(endAt.getTime())) {
      throw new BadRequestException(`Invalid saleEndAt date for SKU '${sku}'`);
    }
    if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
      throw new BadRequestException(
        `Sale end date must be after sale start date for SKU '${sku}'`,
      );
    }

    if (input.salePercentage !== undefined) {
      if (input.salePercentage === null || Number(input.salePercentage) === 0) {
        return { salePrice: null, salePercentage: null, saleStartAt: null, saleEndAt: null };
      }
      const pct = Number(input.salePercentage);
      if (!Number.isFinite(pct) || pct <= 0 || pct >= 100) {
        throw new BadRequestException(
          `Sale percentage (${pct}) must be greater than 0 and less than 100 for SKU '${sku}'`,
        );
      }
      return {
        salePrice: calculateSalePriceFromPercentage(regularPrice, pct),
        salePercentage: Math.round(pct * 100) / 100,
        saleStartAt: startAt,
        saleEndAt: endAt,
      };
    }

    if (input.salePrice !== undefined && input.salePrice !== null) {
      const sl = Number(input.salePrice);
      if (sl > regularPrice) {
        throw new BadRequestException(
          `Sale price (${sl}) cannot be greater than regular price (${regularPrice}) for SKU '${sku}'`,
        );
      }
      return {
        salePrice: sl,
        salePercentage: calculateSalePercentageFromPrice(regularPrice, sl),
        saleStartAt: startAt,
        saleEndAt: endAt,
      };
    }

    return {
      salePrice: null,
      salePercentage: null,
      saleStartAt: null,
      saleEndAt: null,
    };
  }

  /**
   * Format text into a clean lowercase kebab-case slug
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Generate a unique slug by appending incremental numeric counters
   */
  private async generateUniqueSlug(
    baseText: string,
    excludeId?: string,
  ): Promise<string> {
    const baseSlug = this.slugify(baseText) || 'product';
    let candidate = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });

      if (!existing || (excludeId && existing.id === excludeId)) {
        return candidate;
      }

      candidate = `${baseSlug}-${counter}`;
      counter++;
    }
  }

  /**
   * Safely delete a file from disk
   */
  private unlinkFile(imageUrl: string): void {
    try {
      if (imageUrl && imageUrl.startsWith('/uploads/products/')) {
        const filename = imageUrl.replace('/uploads/products/', '');
        const fullPath = join(process.cwd(), 'uploads', 'products', filename);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      }
    } catch {
      // Ignore filesystem unlink errors to prevent blocking DB operations
    }
  }

  /**
   * Map raw product entity to ProductResponseDto
   */
  private mapProductResponse(product: any): ProductResponseDto {
    const images: ProductImageResponseDto[] = (product.images || []).map(
      (img: any) => ({
        id: img.id,
        productId: img.productId,
        imageUrl: img.imageUrl,
        altText: img.altText,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
        createdAt: img.createdAt,
      }),
    );

    const primaryImage =
      images.find((img) => img.isPrimary) ||
      (product.thumbnailUrl
        ? {
          id: 'thumbnail',
          productId: product.id,
          imageUrl: product.thumbnailUrl,
          altText: product.title,
          isPrimary: true,
          sortOrder: -1,
          createdAt: product.createdAt,
        }
        : images.length > 0
          ? images[0]
          : null);

    const variants: ProductVariantResponseDto[] = (product.variants || []).map(
      (v: any) => {
        const attributes = (v.attributes || []).map((attrRel: any) => ({
          attributeValueId: attrRel.attributeValueId,
          value: attrRel.attributeValue?.value || '',
          label: attrRel.attributeValue?.label || null,
          colorCode: attrRel.attributeValue?.colorCode || null,
          attributeName: attrRel.attributeValue?.attribute?.name || '',
          attributeSlug: attrRel.attributeValue?.attribute?.slug || '',
        }));

        const regPrice = Number(v.regularPrice);
        const slPrice = resolveEffectiveSalePrice(v);
        const salePct =
          v.salePercentage !== null && v.salePercentage !== undefined
            ? Number(v.salePercentage)
            : calculateSalePercentageFromPrice(regPrice, slPrice);

        return {
          id: v.id,
          productId: v.productId,
          sku: v.sku,
          barcode: v.barcode,
          regularPrice: regPrice,
          salePrice: slPrice,
          salePercentage: salePct,
          saleStartAt: v.saleStartAt ?? null,
          saleEndAt: v.saleEndAt ?? null,
          weightGrams: v.weightGrams,
          imageId: v.imageId,
          imageUrl: v.imageUrl || v.image?.imageUrl || null,
          image: v.image
            ? {
              id: v.image.id,
              productId: v.image.productId,
              imageUrl: v.image.imageUrl,
              altText: v.image.altText,
              isPrimary: v.image.isPrimary,
              sortOrder: v.image.sortOrder,
              createdAt: v.image.createdAt,
            }
            : null,
          isActive: v.isActive,
          attributes,
          productTitle: product.title,
          createdAt: v.createdAt,
          updatedAt: v.updatedAt,
        };
      },
    );

    const prices: number[] = variants
      .map((v) => (v.salePrice !== null ? v.salePrice : v.regularPrice))
      .filter((p): p is number => typeof p === 'number' && !isNaN(p));

    const minPrice = prices.length > 0 ? Math.min(...prices) : undefined;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : undefined;

    const tags = (product.tags || []).map((pt: any) => ({
      id: pt.tag?.id || pt.tagId,
      name: pt.tag?.name || '',
      slug: pt.tag?.slug || '',
      colorCode: pt.tag?.colorCode || null,
    }));

    return {
      id: product.id,
      title: product.title,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      thumbnailUrl: product.thumbnailUrl || null,
      categoryId: product.categoryId,
      category: {
        id: product.category?.id || product.categoryId,
        name: product.category?.name || '',
        slug: product.category?.slug || '',
      },
      brandId: product.brandId,
      brand: product.brand
        ? {
          id: product.brand.id,
          name: product.brand.name,
          slug: product.brand.slug,
        }
        : null,
      isFeatured: product.isFeatured,
      isActive: product.isActive,
      warrantyText: product.warrantyText,
      specifications: product.specifications,
      images,
      variants,
      tags,
      primaryImage,
      minPrice,
      maxPrice,
      variantCount: variants.length,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  /**
   * Create a new product with initial variants and attribute bindings
   */
  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    // 1. Validate Category
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException(
        `Category with ID '${dto.categoryId}' does not exist`,
      );
    }

    // 2. Validate Brand if supplied
    if (dto.brandId) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brandId },
        select: { id: true },
      });
      if (!brand) {
        throw new BadRequestException(
          `Brand with ID '${dto.brandId}' does not exist`,
        );
      }
    }

    // 3. Resolve slug
    let slug: string;
    if (dto.slug && dto.slug.trim()) {
      const normalized = this.slugify(dto.slug);
      const existing = await this.prisma.product.findUnique({
        where: { slug: normalized },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(
          `Product slug '${normalized}' is already in use`,
        );
      }
      slug = normalized;
    } else {
      slug = await this.generateUniqueSlug(dto.title);
    }

    // 4. Resolve variants
    let variantInputs: CreateProductVariantDto[] = [];
    if (dto.variants && dto.variants.length > 0) {
      variantInputs = dto.variants;
    } else {
      // Fallback simple product variant
      const regularPrice = dto.regularPrice ?? 0.01;
      const sku =
        dto.sku && dto.sku.trim()
          ? dto.sku.trim()
          : `${slug.toUpperCase().replace(/[^A-Z0-9]/g, '')}-001`;

      variantInputs = [
        {
          sku,
          regularPrice,
          salePrice: dto.salePrice,
          salePercentage: dto.salePercentage,
          saleStartAt: dto.saleStartAt,
          saleEndAt: dto.saleEndAt,
          weightGrams: dto.weightGrams,
          isActive: true,
        },
      ];
    }

    // 5. Validate variants (SKU uniqueness, sale percentage/price & schedule)
    const skus = new Set<string>();
    const resolvedVariantSales = new Map<
      string,
      {
        salePrice: number | null;
        salePercentage: number | null;
        saleStartAt: Date | null;
        saleEndAt: Date | null;
      }
    >();
    for (const v of variantInputs) {
      const normalizedSku = v.sku.trim();
      if (skus.has(normalizedSku)) {
        throw new ConflictException(
          `Duplicate SKU '${normalizedSku}' in request payload`,
        );
      }
      skus.add(normalizedSku);

      resolvedVariantSales.set(
        normalizedSku,
        this.normalizeVariantSaleInput(normalizedSku, v.regularPrice, v),
      );

      // Check DB uniqueness
      const existingSku = await this.prisma.productVariant.findUnique({
        where: { sku: normalizedSku },
        select: { id: true },
      });
      if (existingSku) {
        throw new ConflictException(
          `SKU '${normalizedSku}' already exists in catalog`,
        );
      }
    }

    // 6. Validate AttributeValue IDs if any
    for (const v of variantInputs) {
      if (v.attributeValueIds && v.attributeValueIds.length > 0) {
        const found = await this.prisma.attributeValue.findMany({
          where: { id: { in: v.attributeValueIds } },
          select: { id: true },
        });
        if (found.length !== v.attributeValueIds.length) {
          throw new BadRequestException(
            `One or more attribute value IDs do not exist`,
          );
        }
      }
    }

    // 7. Persist in transaction
    const createdProduct = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          title: dto.title.trim(),
          slug,
          description: dto.description,
          shortDescription: dto.shortDescription?.trim() || null,
          thumbnailUrl: dto.thumbnailUrl?.trim() || null,
          categoryId: dto.categoryId,
          brandId: dto.brandId || null,
          warrantyText:
            dto.warrantyText !== undefined
              ? (dto.warrantyText?.trim() || null)
              : 'Official BTRC / Warranty',
          specifications: dto.specifications ?? undefined,
          isFeatured: dto.isFeatured ?? false,
          isActive: dto.isActive ?? true,
        },
      });

      for (const v of variantInputs) {
        const normalizedSku = v.sku.trim();
        const saleData = resolvedVariantSales.get(normalizedSku) ?? {
          salePrice: null,
          salePercentage: null,
          saleStartAt: null,
          saleEndAt: null,
        };
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: normalizedSku,
            barcode: v.barcode?.trim() || null,
            regularPrice: v.regularPrice,
            salePrice: saleData.salePrice,
            salePercentage: saleData.salePercentage,
            saleStartAt: saleData.saleStartAt,
            saleEndAt: saleData.saleEndAt,
            weightGrams: v.weightGrams ?? null,
            imageId: v.imageId || null,
            imageUrl: v.imageUrl?.trim() || null,
            isActive: v.isActive ?? true,
          },
        });

        // Initialize default inventory balance for the new variant
        await tx.inventory.create({
          data: {
            variantId: variant.id,
            quantity: 0,
            reservedQuantity: 0,
            lowStockThreshold: 5,
          },
        });

        if (v.attributeValueIds && v.attributeValueIds.length > 0) {
          await tx.productVariantAttributeValue.createMany({
            data: v.attributeValueIds.map((attrValId) => ({
              variantId: variant.id,
              attributeValueId: attrValId,
            })),
          });
        }
      }

      // Resolve and link tags if provided
      if (
        (dto.tagIds && dto.tagIds.length > 0) ||
        (dto.tags && dto.tags.length > 0)
      ) {
        const resolvedTagIds = await this.tagsService.resolveOrCreateTags(
          dto.tagIds,
          dto.tags,
          tx,
        );
        if (resolvedTagIds.length > 0) {
          await tx.productTag.createMany({
            data: resolvedTagIds.map((tagId) => ({
              productId: product.id,
              tagId,
            })),
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: {
          category: true,
          brand: true,
          images: { orderBy: { sortOrder: 'asc' } },
          tags: {
            include: { tag: true },
          },
          variants: {
            include: {
              image: true,
              attributes: {
                include: {
                  attributeValue: {
                    include: { attribute: true },
                  },
                },
              },
            },
          },
        },
      });
    });

    return this.mapProductResponse(createdProduct);
  }

  /**
   * Find paginated products with filter and search
   */
  async findAll(query: ProductQueryDto): Promise<PaginatedProductResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: term, mode: 'insensitive' } } } },
      ];
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    if (query.brandId) {
      where.brandId = query.brandId;
    }

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured;
    }

    if (query.tagId) {
      where.tags = {
        some: { tagId: query.tagId },
      };
    }

    if (query.tagSlug) {
      where.tags = {
        some: { tag: { slug: query.tagSlug } },
      };
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput = {};
    const sortField = query.sortBy || 'createdAt';
    const sortDir = query.sortOrder || 'desc';
    orderBy[sortField] = sortDir;

    const [total, items] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: true,
          brand: true,
          images: { orderBy: { sortOrder: 'asc' } },
          tags: {
            include: { tag: true },
          },
          variants: {
            include: {
              image: true,
              attributes: {
                include: {
                  attributeValue: {
                    include: { attribute: true },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      data: items.map((p) => this.mapProductResponse(p)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Find a single product by ID or slug
   */
  async findOne(idOrSlug: string): Promise<ProductResponseDto> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      idOrSlug,
    );

    const product = await this.prisma.product.findFirst({
      where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        category: true,
        brand: true,
        images: { orderBy: { sortOrder: 'asc' } },
        tags: {
          include: { tag: true },
        },
        variants: {
          include: {
            image: true,
            attributes: {
              include: {
                attributeValue: {
                  include: { attribute: true },
                },
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product '${idOrSlug}' not found`);
    }

    return this.mapProductResponse(product);
  }

  /**
   * Update master product attributes and details
   */
  async update(id: string, dto: UpdateProductDto): Promise<ProductResponseDto> {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });
    if (!existing) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    // Validate category if provided
    if (dto.categoryId && dto.categoryId !== existing.categoryId) {
      const cat = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!cat) {
        throw new BadRequestException(
          `Category with ID '${dto.categoryId}' does not exist`,
        );
      }
    }

    // Validate brand if provided
    if (dto.brandId && dto.brandId !== existing.brandId) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brandId },
        select: { id: true },
      });
      if (!brand) {
        throw new BadRequestException(
          `Brand with ID '${dto.brandId}' does not exist`,
        );
      }
    }

    // Handle slug update
    let slug = existing.slug;
    if (dto.slug && dto.slug.trim()) {
      const normalized = this.slugify(dto.slug);
      if (normalized !== existing.slug) {
        const conflict = await this.prisma.product.findUnique({
          where: { slug: normalized },
          select: { id: true },
        });
        if (conflict && conflict.id !== id) {
          throw new ConflictException(
            `Product slug '${normalized}' is already in use`,
          );
        }
        slug = normalized;
      }
    }

    // Validate variants if provided
    const updatedVariantSales = new Map<
      string,
      {
        salePrice: number | null;
        salePercentage: number | null;
        saleStartAt: Date | null;
        saleEndAt: Date | null;
      }
    >();
    if (dto.variants !== undefined && Array.isArray(dto.variants) && dto.variants.length > 0) {
      const skus = new Set<string>();
      for (const v of dto.variants) {
        const normalizedSku = v.sku.trim();
        if (skus.has(normalizedSku)) {
          throw new ConflictException(
            `Duplicate SKU '${normalizedSku}' in request payload`,
          );
        }
        skus.add(normalizedSku);

        updatedVariantSales.set(
          normalizedSku,
          this.normalizeVariantSaleInput(normalizedSku, v.regularPrice, v),
        );

        const existingSku = await this.prisma.productVariant.findUnique({
          where: { sku: normalizedSku },
          select: { id: true, productId: true },
        });
        if (existingSku && existingSku.productId !== id) {
          throw new ConflictException(
            `SKU '${normalizedSku}' already exists in catalog under another product`,
          );
        }

        if (v.imageId) {
          const foundImg = await this.prisma.productImage.findFirst({
            where: { id: v.imageId, productId: id },
            select: { id: true },
          });
          if (!foundImg) {
            throw new BadRequestException(
              `Image with ID '${v.imageId}' does not belong to this product`,
            );
          }
        }

        if (v.attributeValueIds && v.attributeValueIds.length > 0) {
          const found = await this.prisma.attributeValue.findMany({
            where: { id: { in: v.attributeValueIds } },
            select: { id: true },
          });
          if (found.length !== v.attributeValueIds.length) {
            throw new BadRequestException(
              `One or more attribute value IDs do not exist`,
            );
          }
        }
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          title: dto.title !== undefined ? dto.title.trim() : undefined,
          slug,
          description: dto.description !== undefined ? dto.description : undefined,
          shortDescription:
            dto.shortDescription !== undefined
              ? dto.shortDescription?.trim() || null
              : undefined,
          thumbnailUrl:
            dto.thumbnailUrl !== undefined
              ? dto.thumbnailUrl?.trim() || null
              : undefined,
          categoryId: dto.categoryId !== undefined ? dto.categoryId : undefined,
          brandId: dto.brandId !== undefined ? dto.brandId || null : undefined,
          warrantyText:
            dto.warrantyText !== undefined
              ? (dto.warrantyText?.trim() || null)
              : undefined,
          specifications:
            dto.specifications !== undefined
              ? dto.specifications
              : undefined,
          isFeatured: dto.isFeatured !== undefined ? dto.isFeatured : undefined,
          isActive: dto.isActive !== undefined ? dto.isActive : undefined,
        },
      });

      if (dto.variants !== undefined && Array.isArray(dto.variants) && dto.variants.length > 0) {
        // Remove existing variants for this product
        await tx.productVariant.deleteMany({
          where: { productId: id },
        });

        // Insert new / updated variants
        for (const v of dto.variants) {
          const normalizedSku = v.sku.trim();
          const saleData = updatedVariantSales.get(normalizedSku) ?? {
            salePrice: null,
            salePercentage: null,
            saleStartAt: null,
            saleEndAt: null,
          };
          const variant = await tx.productVariant.create({
            data: {
              productId: id,
              sku: normalizedSku,
              barcode: v.barcode?.trim() || null,
              regularPrice: v.regularPrice,
              salePrice: saleData.salePrice,
              salePercentage: saleData.salePercentage,
              saleStartAt: saleData.saleStartAt,
              saleEndAt: saleData.saleEndAt,
              weightGrams: v.weightGrams ?? null,
              imageId: v.imageId || null,
              imageUrl: v.imageUrl?.trim() || null,
              isActive: v.isActive ?? true,
            },
          });

          // Initialize default inventory balance for the new variant
          await tx.inventory.create({
            data: {
              variantId: variant.id,
              quantity: 0,
              reservedQuantity: 0,
              lowStockThreshold: 5,
            },
          });

          if (v.attributeValueIds && v.attributeValueIds.length > 0) {
            await tx.productVariantAttributeValue.createMany({
              data: v.attributeValueIds.map((attrValId) => ({
                variantId: variant.id,
                attributeValueId: attrValId,
              })),
            });
          }
        }
      }

      // Handle tags update if provided
      if (dto.tagIds !== undefined || dto.tags !== undefined) {
        const resolvedTagIds = await this.tagsService.resolveOrCreateTags(
          dto.tagIds || [],
          dto.tags || [],
          tx,
        );

        await tx.productTag.deleteMany({
          where: { productId: id },
        });

        if (resolvedTagIds.length > 0) {
          await tx.productTag.createMany({
            data: resolvedTagIds.map((tagId) => ({
              productId: id,
              tagId,
            })),
          });
        }
      }
    });

    return this.findOne(id);
  }

  /**
   * Delete product, variants, images, and unlinks files from disk
   */
  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    // Delete files from disk
    for (const img of product.images) {
      this.unlinkFile(img.imageUrl);
    }

    // Delete in DB (cascades to images, variants, variant attributes)
    await this.prisma.product.delete({
      where: { id },
    });

    return {
      success: true,
      message: `Product '${product.title}' and associated assets deleted successfully`,
    };
  }

  /**
   * Upload multiple gallery images for a product
   */
  async uploadImages(
    productId: string,
    files: Express.Multer.File[],
  ): Promise<ProductImageResponseDto[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one image file is required');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID '${productId}' not found`);
    }

    const hasPrimary = product.images.some((img) => img.isPrimary);
    const maxSort =
      product.images.length > 0
        ? Math.max(...product.images.map((img) => img.sortOrder))
        : -1;

    const createdImages = await this.prisma.$transaction(async (tx) => {
      const records = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isPrimary = !hasPrimary && i === 0;
        const img = await tx.productImage.create({
          data: {
            productId,
            imageUrl: `/uploads/products/${file.filename}`,
            isPrimary,
            sortOrder: maxSort + i + 1,
          },
        });
        records.push(img);
      }
      return records;
    });

    return createdImages.map((img) => ({
      id: img.id,
      productId: img.productId,
      imageUrl: img.imageUrl,
      altText: img.altText,
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder,
      createdAt: img.createdAt,
    }));
  }

  /**
   * Update gallery image details (primary cover, alt text, sortOrder)
   */
  async updateImage(
    productId: string,
    imageId: string,
    dto: UpdateProductImageDto,
  ): Promise<ProductImageResponseDto> {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) {
      throw new NotFoundException(`Image with ID '${imageId}' not found for product`);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        // Demote previous primary images
        await tx.productImage.updateMany({
          where: { productId, id: { not: imageId } },
          data: { isPrimary: false },
        });
      }

      return tx.productImage.update({
        where: { id: imageId },
        data: {
          altText: dto.altText !== undefined ? dto.altText : undefined,
          isPrimary: dto.isPrimary !== undefined ? dto.isPrimary : undefined,
          sortOrder: dto.sortOrder !== undefined ? dto.sortOrder : undefined,
        },
      });
    });

    return {
      id: updated.id,
      productId: updated.productId,
      imageUrl: updated.imageUrl,
      altText: updated.altText,
      isPrimary: updated.isPrimary,
      sortOrder: updated.sortOrder,
      createdAt: updated.createdAt,
    };
  }

  /**
   * Delete a single gallery image and unlink from disk
   */
  async deleteImage(
    productId: string,
    imageId: string,
  ): Promise<{ success: boolean; message: string }> {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) {
      throw new NotFoundException(`Image with ID '${imageId}' not found`);
    }

    this.unlinkFile(image.imageUrl);

    await this.prisma.productImage.delete({
      where: { id: imageId },
    });

    // If deleted image was primary, make the next image primary if available
    if (image.isPrimary) {
      const next = await this.prisma.productImage.findFirst({
        where: { productId },
        orderBy: { sortOrder: 'asc' },
      });
      if (next) {
        await this.prisma.productImage.update({
          where: { id: next.id },
          data: { isPrimary: true },
        });
      }
    }

    return { success: true, message: 'Image deleted successfully' };
  }

  /**
   * Reorder gallery images
   */
  async reorderImages(
    productId: string,
    dto: ReorderProductImagesDto,
  ): Promise<ProductImageResponseDto[]> {
    const images = await this.prisma.productImage.findMany({
      where: { productId, id: { in: dto.imageIds } },
    });

    if (images.length !== dto.imageIds.length) {
      throw new BadRequestException('One or more image IDs are invalid');
    }

    await this.prisma.$transaction(
      dto.imageIds.map((id, index) =>
        this.prisma.productImage.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );

    const reordered = await this.prisma.productImage.findMany({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });

    return reordered.map((img) => ({
      id: img.id,
      productId: img.productId,
      imageUrl: img.imageUrl,
      altText: img.altText,
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder,
      createdAt: img.createdAt,
    }));
  }

  /**
   * Query variants across products (global SKU index)
   */
  async findAllVariants(query: VariantQueryDto): Promise<PaginatedVariantResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductVariantWhereInput = {};

    if (query.productId) {
      where.productId = query.productId;
    }

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { sku: { contains: term, mode: 'insensitive' } },
        { barcode: { contains: term, mode: 'insensitive' } },
        { product: { title: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.productVariant.count({ where }),
      this.prisma.productVariant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { title: true } },
          image: true,
          attributes: {
            include: {
              attributeValue: {
                include: { attribute: true },
              },
            },
          },
        },
      }),
    ]);

    const data: ProductVariantResponseDto[] = items.map((v) => ({
      id: v.id,
      productId: v.productId,
      sku: v.sku,
      barcode: v.barcode,
      regularPrice: Number(v.regularPrice),
      salePrice: resolveEffectiveSalePrice(v),
      salePercentage:
        v.salePercentage !== null && v.salePercentage !== undefined
          ? Number(v.salePercentage)
          : calculateSalePercentageFromPrice(
            Number(v.regularPrice),
            v.salePrice !== null ? Number(v.salePrice) : null,
          ),
      saleStartAt: v.saleStartAt ?? null,
      saleEndAt: v.saleEndAt ?? null,
      weightGrams: v.weightGrams,
      imageId: v.imageId,
      imageUrl: v.imageUrl || v.image?.imageUrl || null,
      image: v.image
        ? {
          id: v.image.id,
          productId: v.image.productId,
          imageUrl: v.image.imageUrl,
          altText: v.image.altText,
          isPrimary: v.image.isPrimary,
          sortOrder: v.image.sortOrder,
          createdAt: v.image.createdAt,
        }
        : null,
      isActive: v.isActive,
      attributes: v.attributes.map((attrRel) => ({
        attributeValueId: attrRel.attributeValueId,
        value: attrRel.attributeValue?.value || '',
        label: attrRel.attributeValue?.label || null,
        colorCode: attrRel.attributeValue?.colorCode || null,
        attributeName: attrRel.attributeValue?.attribute?.name || '',
        attributeSlug: attrRel.attributeValue?.attribute?.slug || '',
      })),
      productTitle: v.product?.title || '',
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Update a specific product variant (price, barcode, imageId, isActive)
   */
  async updateVariant(
    id: string,
    dto: UpdateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
      include: { product: true },
    });
    if (!variant) {
      throw new NotFoundException(`Variant with ID '${id}' not found`);
    }

    // Check SKU conflict
    if (dto.sku && dto.sku.trim() !== variant.sku) {
      const conflict = await this.prisma.productVariant.findUnique({
        where: { sku: dto.sku.trim() },
        select: { id: true },
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictException(
          `SKU '${dto.sku.trim()}' is already in use by another variant`,
        );
      }
    }

    // Validate prices & schedule
    const regPrice = dto.regularPrice ?? Number(variant.regularPrice);
    const hasSaleUpdate =
      dto.salePercentage !== undefined ||
      dto.salePrice !== undefined ||
      dto.saleStartAt !== undefined ||
      dto.saleEndAt !== undefined ||
      dto.regularPrice !== undefined;

    const resolvedSale = hasSaleUpdate
      ? this.normalizeVariantSaleInput(dto.sku?.trim() || variant.sku, regPrice, {
        salePercentage:
          dto.salePercentage !== undefined
            ? dto.salePercentage
            : dto.salePrice !== undefined
              ? undefined
              : variant.salePercentage !== null
                ? Number(variant.salePercentage)
                : undefined,
        salePrice:
          dto.salePrice !== undefined
            ? dto.salePrice
            : dto.salePercentage === undefined &&
              variant.salePercentage === null &&
              variant.salePrice !== null
              ? Number(variant.salePrice)
              : undefined,
        saleStartAt:
          dto.saleStartAt !== undefined
            ? dto.saleStartAt
            : variant.saleStartAt,
        saleEndAt:
          dto.saleEndAt !== undefined ? dto.saleEndAt : variant.saleEndAt,
      })
      : null;

    // Validate Option B imageId belonging to same parent product
    if (dto.imageId) {
      const image = await this.prisma.productImage.findFirst({
        where: { id: dto.imageId, productId: variant.productId },
        select: { id: true },
      });
      if (!image) {
        throw new BadRequestException(
          `Image with ID '${dto.imageId}' does not belong to parent product`,
        );
      }
    }

    // Update variant and attributes in transaction
    await this.prisma.$transaction(async (tx) => {
      await tx.productVariant.update({
        where: { id },
        data: {
          sku: dto.sku !== undefined ? dto.sku.trim() : undefined,
          barcode: dto.barcode !== undefined ? dto.barcode?.trim() || null : undefined,
          regularPrice: dto.regularPrice !== undefined ? dto.regularPrice : undefined,
          salePrice: resolvedSale ? resolvedSale.salePrice : undefined,
          salePercentage: resolvedSale ? resolvedSale.salePercentage : undefined,
          saleStartAt: resolvedSale ? resolvedSale.saleStartAt : undefined,
          saleEndAt: resolvedSale ? resolvedSale.saleEndAt : undefined,
          weightGrams: dto.weightGrams !== undefined ? dto.weightGrams : undefined,
          imageId: dto.imageId !== undefined ? dto.imageId : undefined,
          imageUrl:
            dto.imageUrl !== undefined
              ? dto.imageUrl?.trim() || null
              : undefined,
          isActive: dto.isActive !== undefined ? dto.isActive : undefined,
        },
      });

      if (dto.attributeValueIds) {
        await tx.productVariantAttributeValue.deleteMany({
          where: { variantId: id },
        });

        if (dto.attributeValueIds.length > 0) {
          await tx.productVariantAttributeValue.createMany({
            data: dto.attributeValueIds.map((attrValId) => ({
              variantId: id,
              attributeValueId: attrValId,
            })),
          });
        }
      }
    });

    const updated = await this.prisma.productVariant.findUniqueOrThrow({
      where: { id },
      include: {
        product: { select: { title: true } },
        image: true,
        attributes: {
          include: {
            attributeValue: {
              include: { attribute: true },
            },
          },
        },
      },
    });

    return {
      id: updated.id,
      productId: updated.productId,
      sku: updated.sku,
      barcode: updated.barcode,
      regularPrice: Number(updated.regularPrice),
      salePrice: resolveEffectiveSalePrice(updated),
      salePercentage:
        updated.salePercentage !== null && updated.salePercentage !== undefined
          ? Number(updated.salePercentage)
          : calculateSalePercentageFromPrice(
            Number(updated.regularPrice),
            updated.salePrice !== null ? Number(updated.salePrice) : null,
          ),
      saleStartAt: updated.saleStartAt ?? null,
      saleEndAt: updated.saleEndAt ?? null,
      weightGrams: updated.weightGrams,
      imageId: updated.imageId,
      imageUrl: updated.imageUrl || updated.image?.imageUrl || null,
      image: updated.image
        ? {
          id: updated.image.id,
          productId: updated.image.productId,
          imageUrl: updated.image.imageUrl,
          altText: updated.image.altText,
          isPrimary: updated.image.isPrimary,
          sortOrder: updated.image.sortOrder,
          createdAt: updated.image.createdAt,
        }
        : null,
      isActive: updated.isActive,
      attributes: updated.attributes.map((attrRel) => ({
        attributeValueId: attrRel.attributeValueId,
        value: attrRel.attributeValue?.value || '',
        label: attrRel.attributeValue?.label || null,
        colorCode: attrRel.attributeValue?.colorCode || null,
        attributeName: attrRel.attributeValue?.attribute?.name || '',
        attributeSlug: attrRel.attributeValue?.attribute?.slug || '',
      })),
      productTitle: updated.product?.title || '',
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Delete an individual variant
   */
  async deleteVariant(
    id: string,
  ): Promise<{ success: boolean; message: string }> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
      select: { id: true, sku: true, productId: true },
    });
    if (!variant) {
      throw new NotFoundException(`Variant with ID '${id}' not found`);
    }

    const count = await this.prisma.productVariant.count({
      where: { productId: variant.productId },
    });
    if (count <= 1) {
      throw new BadRequestException(
        'Cannot delete the only remaining variant for a product. Deactivate it or delete the product instead.',
      );
    }

    await this.prisma.productVariant.delete({
      where: { id },
    });

    return {
      success: true,
      message: `Variant '${variant.sku}' deleted successfully`,
    };
  }

  /**
   * Helper to resolve a category and all its nested descendant IDs (all levels)
   */
  private async getCategoryAndDescendantIds(slugOrId: {
    slug?: string;
    id?: string;
  }): Promise<string[]> {
    if (!this.prisma.category?.findFirst) {
      return [];
    }

    const root = await this.prisma.category.findFirst({
      where: slugOrId.id
        ? { id: slugOrId.id, isActive: true }
        : { slug: slugOrId.slug, isActive: true },
      select: { id: true },
    });
    if (!root) return [];

    const allIds: string[] = [root.id];
    let frontier: string[] = [root.id];

    while (frontier.length > 0 && this.prisma.category?.findMany) {
      const children: { id: string }[] = await this.prisma.category.findMany({
        where: { parentId: { in: frontier }, isActive: true },
        select: { id: true },
      });
      if (!children || children.length === 0) break;
      const childIds = children.map((c) => c.id);
      allIds.push(...childIds);
      frontier = childIds;
    }

    return allIds;
  }

  /**
   * Find public products with faceted filtering, search, sorting and pagination
   */
  async findPublicProducts(
    query: PublicProductQueryDto,
  ): Promise<PaginatedPublicProductResponseDto> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 12));
    const skip = (page - 1) * limit;

    const andFilters: Prisma.ProductWhereInput[] = [];

    if (query.collectionSlug) {
      const collection = await this.prisma.collection.findUnique({
        where: { slug: query.collectionSlug, isActive: true },
        include: {
          categories: { select: { categoryId: true } },
          tags: { select: { tagId: true } },
          products: {
            select: { productId: true },
            orderBy: [{ isPinned: 'desc' }, { sortOrder: 'asc' }],
          },
        },
      });

      if (collection) {
        const categoryIds = collection.categories.map((c) => c.categoryId);
        const tagIds = collection.tags.map((t) => t.tagId);
        const pinnedProductIds = collection.products.map((p) => p.productId);

        let allCategoryIds = [...categoryIds];
        if (categoryIds.length > 0) {
          const childCategories = await this.prisma.category.findMany({
            where: { parentId: { in: categoryIds } },
            select: { id: true },
          });
          allCategoryIds = [
            ...new Set([...categoryIds, ...childCategories.map((c) => c.id)]),
          ];
        }

        const collectionConditions: Prisma.ProductWhereInput[] = [];
        if (pinnedProductIds.length > 0) {
          collectionConditions.push({ id: { in: pinnedProductIds } });
        }
        if (allCategoryIds.length > 0) {
          collectionConditions.push({ categoryId: { in: allCategoryIds } });
        }
        if (tagIds.length > 0) {
          collectionConditions.push({ tags: { some: { tagId: { in: tagIds } } } });
        }

        if (collectionConditions.length > 0) {
          andFilters.push({ OR: collectionConditions });
        } else if (query.collectionSlug === 'flash-sale') {
          // If flash sale collection is totally empty, fall back to products with discount
          andFilters.push({
            variants: { some: { isActive: true, salePrice: { not: null } } },
          });
        } else if (query.collectionSlug === 'new-arrivals') {
          // Default empty new-arrivals collection falls back to general catalog
        } else {
          andFilters.push({ id: { in: [] } });
        }
      } else {
        andFilters.push({ id: { in: [] } });
      }
    }

    const where: Prisma.ProductWhereInput = {
      isActive: true,
      ...(andFilters.length > 0 ? { AND: andFilters } : {}),
    };

    if (query.categoryId || query.categorySlug) {
      const categoryIds = await this.getCategoryAndDescendantIds({
        id: query.categoryId,
        slug: query.categorySlug,
      });

      if (categoryIds.length > 0) {
        where.categoryId = { in: categoryIds };
      } else if (query.categorySlug) {
        where.category = {
          slug: query.categorySlug,
          isActive: true,
        };
      } else if (query.categoryId) {
        where.categoryId = query.categoryId;
      }
    }

    if (query.brandId) {
      where.brandId = query.brandId;
    }

    if (query.brandSlug) {
      const slugs = query.brandSlug
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      if (slugs.length === 1) {
        where.brand = {
          slug: slugs[0],
          isActive: true,
        };
      } else if (slugs.length > 1) {
        where.brand = {
          slug: { in: slugs },
          isActive: true,
        };
      }
    }

    if (query.tagSlug || query.tags) {
      const tagSlugs = (query.tags || query.tagSlug || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (tagSlugs.length > 0) {
        where.tags = {
          some: {
            tag: {
              slug: { in: tagSlugs },
              isActive: true,
            },
          },
        };
      }
    }

    if (query.q && query.q.trim()) {
      const term = query.q.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
      ];
    }

    const variantConditions: Prisma.ProductVariantWhereInput[] = [
      { isActive: true },
    ];

    if (query.attributeValues && query.attributeValues.trim() && this.prisma.attributeValue?.findMany) {
      const rawValues = query.attributeValues
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);

      if (rawValues.length > 0) {
        const matchedAttrValues = await this.prisma.attributeValue.findMany({
          where: {
            isActive: true,
            OR: [
              { id: { in: rawValues } },
              {
                value: {
                  in: rawValues,
                  mode: 'insensitive',
                },
              },
            ],
          },
          select: {
            id: true,
            attributeId: true,
          },
        });

        const attrGroups: Record<string, string[]> = {};
        for (const av of matchedAttrValues) {
          if (!attrGroups[av.attributeId]) {
            attrGroups[av.attributeId] = [];
          }
          attrGroups[av.attributeId].push(av.id);
        }

        if (Object.keys(attrGroups).length === 0) {
          variantConditions.push({
            id: '00000000-0000-0000-0000-000000000000',
          });
        } else {
          for (const valIds of Object.values(attrGroups)) {
            variantConditions.push({
              attributes: {
                some: {
                  attributeValueId: { in: valIds },
                },
              },
            });
          }
        }
      }
    }

    if (query.hasDiscount) {
      variantConditions.push({
        salePrice: { not: null },
      });
    }

    if (query.inStock) {
      variantConditions.push({
        inventory: {
          quantity: { gt: 0 },
        },
      });
    }

    if (query.minPrice !== undefined && query.minPrice >= 0) {
      variantConditions.push({
        OR: [
          { salePrice: { gte: query.minPrice } },
          {
            AND: [
              { salePrice: null },
              { regularPrice: { gte: query.minPrice } },
            ],
          },
        ],
      });
    }

    if (query.maxPrice !== undefined && query.maxPrice >= 0) {
      variantConditions.push({
        OR: [
          { salePrice: { lte: query.maxPrice } },
          {
            AND: [
              { salePrice: null },
              { regularPrice: { lte: query.maxPrice } },
            ],
          },
        ],
      });
    }

    if (variantConditions.length > 1) {
      where.variants = {
        some: {
          AND: variantConditions,
        },
      };
    }

    let orderBy:
      | Prisma.ProductOrderByWithRelationInput
      | Prisma.ProductOrderByWithRelationInput[] = {
      createdAt: 'desc',
    };

    if (query.sortBy === 'featured') {
      orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
    } else if (query.sortBy === 'newest') {
      orderBy = { createdAt: 'desc' };
    }

    const [total, products] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          brand: {
            select: { id: true, name: true, slug: true, logoUrl: true },
          },
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          tags: {
            where: { tag: { isActive: true } },
            include: {
              tag: {
                select: { id: true, name: true, slug: true, colorCode: true },
              },
            },
          },
          variants: {
            where: { isActive: true },
            include: {
              inventory: true,
            },
          },
          reviews: {
            where: { status: 'APPROVED' },
            select: { rating: true },
          },
        },
      }),
    ]);

    const items: PublicProductSummaryDto[] = products.map((product) => {
      const primaryImage =
        product.images.find((img) => img.isPrimary) || product.images[0] || null;

      const activeVariants = product.variants || [];
      const prices: number[] = [];
      let lowestRegularPrice = 0;
      let lowestSalePrice: number | null = null;
      let hasAnyStock = false;

      if (activeVariants.length > 0) {
        lowestRegularPrice = Number(activeVariants[0].regularPrice);
        for (const v of activeVariants) {
          const reg = Number(v.regularPrice);
          const sale = resolveEffectiveSalePrice(v);
          const effective = sale !== null ? sale : reg;
          prices.push(effective);

          if (reg < lowestRegularPrice) {
            lowestRegularPrice = reg;
          }
          if (
            sale !== null &&
            (lowestSalePrice === null || sale < lowestSalePrice)
          ) {
            lowestSalePrice = sale;
          }

          const stock =
            (v.inventory?.quantity ?? 0) - (v.inventory?.reservedQuantity ?? 0);
          if (stock > 0) {
            hasAnyStock = true;
          }
        }
      }

      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

      let discountPercent: number | null = null;
      if (
        lowestSalePrice !== null &&
        lowestSalePrice < lowestRegularPrice &&
        lowestRegularPrice > 0
      ) {
        discountPercent = Math.round(
          ((lowestRegularPrice - lowestSalePrice) / lowestRegularPrice) * 100,
        );
      }

      const reviews = product.reviews || [];
      const reviewsCount = reviews.length;
      const rating =
        reviewsCount > 0
          ? Number(
            (
              reviews.reduce((acc, r) => acc + r.rating, 0) / reviewsCount
            ).toFixed(1),
          )
          : 0;

      const tags = (product.tags || []).map((pt: any) => ({
        id: pt.tag?.id || pt.tagId,
        name: pt.tag?.name || '',
        slug: pt.tag?.slug || '',
        colorCode: pt.tag?.colorCode || null,
      }));

      return {
        id: product.id,
        title: product.title,
        slug: product.slug,
        shortDescription: product.shortDescription,
        category: product.category,
        brand: product.brand,
        primaryImage: primaryImage
          ? {
            id: primaryImage.id,
            imageUrl: primaryImage.imageUrl,
            altText: primaryImage.altText,
            isPrimary: primaryImage.isPrimary,
            sortOrder: primaryImage.sortOrder,
          }
          : null,
        regularPrice: lowestRegularPrice,
        salePrice: lowestSalePrice,
        minPrice,
        maxPrice,
        discountPercent,
        inStock: hasAnyStock,
        isFeatured: product.isFeatured,
        rating,
        reviewsCount,
        tags,
        createdAt: product.createdAt,
      };
    });

    if (query.sortBy === 'price_asc') {
      items.sort((a, b) => a.minPrice - b.minPrice);
    } else if (query.sortBy === 'price_desc') {
      items.sort((a, b) => b.minPrice - a.minPrice);
    } else if (query.sortBy === 'rating') {
      items.sort((a, b) => b.rating - a.rating);
    }

    // Compute dynamic facets (categories, brands, attributes) based on products in current scope
    const collectionScopeWhere: Prisma.ProductWhereInput = {
      isActive: true,
      ...(andFilters.length > 0 ? { AND: andFilters } : {}),
    };

    const facetProductWhere: Prisma.ProductWhereInput = {
      ...collectionScopeWhere,
    };
    if (where.categoryId) {
      facetProductWhere.categoryId = where.categoryId;
    } else if (where.category) {
      facetProductWhere.category = where.category;
    }

    let facetCategories: PublicProductCategoryDto[] = [];
    if (this.prisma.category?.findMany) {
      try {
        const cats = await this.prisma.category.findMany({
          where: {
            isActive: true,
            products: {
              some: collectionScopeWhere,
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        });
        if (Array.isArray(cats)) {
          facetCategories = cats.filter((c) => Boolean(c && c.id && c.name && c.slug));
        }
      } catch {
        facetCategories = [];
      }
    }
    if (facetCategories.length === 0 && !query.categorySlug && !query.categoryId && items.length > 0) {
      const catMap = new Map<string, PublicProductCategoryDto>();
      for (const item of items) {
        if (item.category?.id && item.category?.name && item.category?.slug) {
          catMap.set(item.category.id, item.category);
        }
      }
      facetCategories = Array.from(catMap.values());
    }

    let facetBrands: PublicProductBrandDto[] = [];
    if (this.prisma.brand?.findMany) {
      try {
        const brands = await this.prisma.brand.findMany({
          where: {
            isActive: true,
            products: {
              some: facetProductWhere,
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        });
        if (Array.isArray(brands)) {
          facetBrands = brands.filter((b) => Boolean(b && b.id && b.name && b.slug));
        }
      } catch {
        facetBrands = [];
      }
    }
    if (facetBrands.length === 0 && !query.brandSlug && !query.brandId && items.length > 0) {
      const brandMap = new Map<string, PublicProductBrandDto>();
      for (const item of items) {
        if (item.brand?.id && item.brand?.name && item.brand?.slug) {
          brandMap.set(item.brand.id, item.brand);
        }
      }
      facetBrands = Array.from(brandMap.values());
    }

    let facetAttributes: FacetAttributeDto[] = [];
    if (this.prisma.productVariantAttributeValue?.findMany) {
      try {
        const variantAttrValues =
          await this.prisma.productVariantAttributeValue.findMany({
            where: {
              variant: {
                isActive: true,
                product: facetProductWhere,
              },
              attributeValue: {
                isActive: true,
                attribute: {
                  isActive: true,
                },
              },
            },
            select: {
              attributeValue: {
                select: {
                  id: true,
                  value: true,
                  label: true,
                  colorCode: true,
                  sortOrder: true,
                  attribute: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                      type: true,
                      sortOrder: true,
                    },
                  },
                },
              },
            },
          });

        const attrMap = new Map<string, FacetAttributeDto>();
        const seenValues = new Set<string>();

        for (const item of variantAttrValues) {
          const av = item.attributeValue;
          if (!av || !av.attribute) continue;
          const attr = av.attribute;

          if (!attrMap.has(attr.id)) {
            attrMap.set(attr.id, {
              id: attr.id,
              name: attr.name,
              slug: attr.slug,
              type: attr.type,
              values: [],
            });
          }

          const valueKey = `${attr.id}:${av.id}`;
          if (!seenValues.has(valueKey)) {
            seenValues.add(valueKey);
            attrMap.get(attr.id)!.values.push({
              id: av.id,
              value: av.value,
              label: av.label || av.value,
              colorCode: av.colorCode,
            });
          }
        }

        facetAttributes = Array.from(attrMap.values()).map((attr) => ({
          ...attr,
          values: attr.values.sort((a, b) =>
            (a.label || a.value).localeCompare(b.label || b.value),
          ),
        }));
      } catch {
        facetAttributes = [];
      }
    }

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      facets: {
        categories: facetCategories,
        brands: facetBrands,
        attributes: facetAttributes,
      },
    };
  }

  /**
   * Find a single active public product by unique slug
   */
  async findPublicProductBySlug(slug: string): Promise<PublicProductDetailDto> {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        brand: {
          select: { id: true, name: true, slug: true, logoUrl: true },
        },
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        tags: {
          where: { tag: { isActive: true } },
          include: {
            tag: {
              select: { id: true, name: true, slug: true, colorCode: true },
            },
          },
        },
        variants: {
          where: { isActive: true },
          include: {
            inventory: true,
            attributes: {
              include: {
                attributeValue: {
                  include: {
                    attribute: true,
                  },
                },
              },
            },
          },
        },
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException(`Product with slug '${slug}' not found`);
    }

    const reviews = product.reviews || [];
    const reviewsCount = reviews.length;
    const rating =
      reviewsCount > 0
        ? Number(
          (
            reviews.reduce((acc, r) => acc + r.rating, 0) / reviewsCount
          ).toFixed(1),
        )
        : 0;

    const mappedVariants = product.variants.map((v) => {
      const reg = Number(v.regularPrice);
      const sale = resolveEffectiveSalePrice(v);
      const stock = Math.max(
        0,
        (v.inventory?.quantity ?? 0) - (v.inventory?.reservedQuantity ?? 0),
      );
      const inStock = stock > 0;
      let discountPercent: number | null = null;
      if (sale !== null && sale < reg && reg > 0) {
        discountPercent = Math.round(((reg - sale) / reg) * 100);
      }

      const attributes = (v.attributes || []).map((rel) => ({
        attributeName: rel.attributeValue?.attribute?.name || '',
        attributeSlug: rel.attributeValue?.attribute?.slug || '',
        attributeType: rel.attributeValue?.attribute?.type || 'TEXT',
        value: rel.attributeValue?.value || '',
        label: rel.attributeValue?.label || null,
        colorCode: rel.attributeValue?.colorCode || null,
      }));

      return {
        id: v.id,
        sku: v.sku,
        barcode: v.barcode,
        regularPrice: reg,
        salePrice: sale,
        discountPercent,
        weightGrams: v.weightGrams,
        imageUrl: v.imageUrl,
        inStock,
        stockQuantity: stock,
        attributes,
      };
    });

    // Related products in the same category
    const related = await this.prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        brand: {
          select: { id: true, name: true, slug: true, logoUrl: true },
        },
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        variants: {
          where: { isActive: true },
          include: {
            inventory: true,
          },
        },
        reviews: {
          where: { status: 'APPROVED' },
          select: { rating: true },
        },
        tags: {
          include: { tag: true },
        },
      },
    });

    const relatedProducts: PublicProductSummaryDto[] = related.map(
      (relProd) => {
        const primaryImage =
          relProd.images.find((img) => img.isPrimary) ||
          relProd.images[0] ||
          null;
        const activeVariants = relProd.variants || [];
        const prices: number[] = [];
        let lowestRegularPrice = 0;
        let lowestSalePrice: number | null = null;
        let hasAnyStock = false;

        if (activeVariants.length > 0) {
          lowestRegularPrice = Number(activeVariants[0].regularPrice);
          for (const v of activeVariants) {
            const r = Number(v.regularPrice);
            const s = resolveEffectiveSalePrice(v);
            prices.push(s !== null ? s : r);
            if (r < lowestRegularPrice) lowestRegularPrice = r;
            if (
              s !== null &&
              (lowestSalePrice === null || s < lowestSalePrice)
            ) {
              lowestSalePrice = s;
            }
            if (
              (v.inventory?.quantity ?? 0) -
              (v.inventory?.reservedQuantity ?? 0) >
              0
            ) {
              hasAnyStock = true;
            }
          }
        }

        const relReviews = relProd.reviews || [];
        const relCount = relReviews.length;
        const relRating =
          relCount > 0
            ? Number(
              (
                relReviews.reduce((acc, r) => acc + r.rating, 0) / relCount
              ).toFixed(1),
            )
            : 0;

        return {
          id: relProd.id,
          title: relProd.title,
          slug: relProd.slug,
          shortDescription: relProd.shortDescription,
          category: relProd.category,
          brand: relProd.brand,
          primaryImage: primaryImage
            ? {
              id: primaryImage.id,
              imageUrl: primaryImage.imageUrl,
              altText: primaryImage.altText,
              isPrimary: primaryImage.isPrimary,
              sortOrder: primaryImage.sortOrder,
            }
            : null,
          regularPrice: lowestRegularPrice,
          salePrice: lowestSalePrice,
          minPrice: prices.length > 0 ? Math.min(...prices) : 0,
          maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
          discountPercent:
            lowestSalePrice !== null &&
              lowestSalePrice < lowestRegularPrice &&
              lowestRegularPrice > 0
              ? Math.round(
                ((lowestRegularPrice - lowestSalePrice) /
                  lowestRegularPrice) *
                100,
              )
              : null,
          inStock: hasAnyStock,
          isFeatured: relProd.isFeatured,
          rating: relRating,
          reviewsCount: relCount,
          tags: (relProd.tags || []).map((pt: any) =>
            pt.tag
              ? {
                id: pt.tag.id,
                name: pt.tag.name,
                slug: pt.tag.slug,
                colorCode: pt.tag.colorCode,
              }
              : {
                id: pt.id,
                name: pt.name,
                slug: pt.slug,
                colorCode: pt.colorCode,
              },
          ),
          createdAt: relProd.createdAt,
        };
      },
    );

    return {
      id: product.id,
      title: product.title,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      isFeatured: product.isFeatured,
      category: product.category,
      brand: product.brand,
      images: product.images.map((img) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      })),
      variants: mappedVariants,
      tags: (product.tags || []).map((pt: any) => ({
        id: pt.tag?.id || pt.tagId,
        name: pt.tag?.name || '',
        slug: pt.tag?.slug || '',
        colorCode: pt.tag?.colorCode || null,
      })),
      rating,
      reviewsCount,
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        reviewerName: r.user?.name || 'Verified Customer',
        isVerifiedPurchase: r.isVerifiedPurchase,
        createdAt: r.createdAt,
      })),
      relatedProducts,
      warrantyText: product.warrantyText,
      specifications: product.specifications,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  /**
   * Search suggestions for autocomplete header search
   */
  async getSearchSuggestions(q?: string): Promise<SearchSuggestionsDto> {
    if (!q || !q.trim()) {
      return { products: [], categories: [] };
    }
    const term = q.trim();

    const [products, categories] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          isActive: true,
          OR: [
            { title: { contains: term, mode: 'insensitive' } },
            { slug: { contains: term, mode: 'insensitive' } },
          ],
        },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { name: true } },
          images: { where: { isPrimary: true }, take: 1 },
          variants: {
            where: { isActive: true },
            take: 1,
            select: {
              regularPrice: true,
              salePrice: true,
              salePercentage: true,
              saleStartAt: true,
              saleEndAt: true,
            },
          },
        },
      }),
      this.prisma.category.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { slug: { contains: term, mode: 'insensitive' } },
          ],
        },
        take: 3,
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return {
      products: products.map((p) => {
        const v = p.variants[0];
        const effectiveSale = v ? resolveEffectiveSalePrice(v) : null;
        const price = v
          ? effectiveSale !== null
            ? effectiveSale
            : Number(v.regularPrice)
          : 0;
        const img = p.images[0]?.imageUrl || null;
        return {
          id: p.id,
          title: p.title,
          slug: p.slug,
          price,
          image: img,
          category: p.category?.name || 'General',
        };
      }),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      })),
    };
  }

  /**
   * Helper to map raw product model to PublicProductSummaryDto
   */
  mapProductToSummary(product: any): PublicProductSummaryDto {
    const primaryImage =
      product.images?.find((img: any) => img.isPrimary) ||
      product.images?.[0] ||
      null;

    const activeVariants = (product.variants || []).filter(
      (v: any) => v.isActive !== false,
    );
    let lowestRegularPrice = 0;
    let lowestSalePrice: number | null = null;
    let hasAnyStock = false;
    const prices: number[] = [];

    if (activeVariants.length > 0) {
      lowestRegularPrice = Number(activeVariants[0].regularPrice);
      for (const v of activeVariants) {
        const reg = Number(v.regularPrice);
        const sale = resolveEffectiveSalePrice(v);
        const effective = sale !== null && sale < reg ? sale : reg;
        prices.push(effective);

        if (reg < lowestRegularPrice) {
          lowestRegularPrice = reg;
        }
        if (
          sale !== null &&
          (lowestSalePrice === null || sale < lowestSalePrice)
        ) {
          lowestSalePrice = sale;
        }

        const stock =
          (v.inventory?.quantity ?? 0) - (v.inventory?.reservedQuantity ?? 0);
        if (stock > 0) {
          hasAnyStock = true;
        }
      }
    }

    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

    let discountPercent: number | null = null;
    if (
      lowestSalePrice !== null &&
      lowestSalePrice < lowestRegularPrice &&
      lowestRegularPrice > 0
    ) {
      discountPercent = Math.round(
        ((lowestRegularPrice - lowestSalePrice) / lowestRegularPrice) * 100,
      );
    }

    const reviews = product.reviews || [];
    const reviewsCount = reviews.length;
    const rating =
      reviewsCount > 0
        ? Number(
          (
            reviews.reduce((acc: number, r: any) => acc + r.rating, 0) /
            reviewsCount
          ).toFixed(1),
        )
        : 0;

    return {
      id: product.id,
      title: product.title,
      slug: product.slug,
      shortDescription: product.shortDescription,
      category: product.category,
      brand: product.brand,
      primaryImage: primaryImage
        ? {
          id: primaryImage.id,
          imageUrl: primaryImage.imageUrl,
          altText: primaryImage.altText,
          isPrimary: primaryImage.isPrimary,
          sortOrder: primaryImage.sortOrder,
        }
        : null,
      regularPrice: lowestRegularPrice,
      salePrice: lowestSalePrice,
      minPrice,
      maxPrice,
      discountPercent,
      inStock: hasAnyStock,
      isFeatured: product.isFeatured,
      rating,
      reviewsCount,
      tags: (product.tags || []).map((pt: any) =>
        pt.tag
          ? {
            id: pt.tag.id,
            name: pt.tag.name,
            slug: pt.tag.slug,
            colorCode: pt.tag.colorCode,
          }
          : {
            id: pt.id,
            name: pt.name,
            slug: pt.slug,
            colorCode: pt.colorCode,
          },
      ),
      createdAt: product.createdAt,
    };
  }

  /**
   * Get curated products for storefront homepage (Flash Deals, Featured, New Arrivals, Best Sellers)
   */
  async getCuratedProducts(): Promise<CuratedProductsDto> {
    const publicInclude = {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
      tags: { include: { tag: true } },
      images: {
        select: {
          id: true,
          imageUrl: true,
          altText: true,
          isPrimary: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: 'asc' as const },
      },
      variants: {
        where: { isActive: true },
        select: {
          id: true,
          sku: true,
          regularPrice: true,
          salePrice: true,
          salePercentage: true,
          saleStartAt: true,
          saleEndAt: true,
          weightGrams: true,
          inventory: {
            select: {
              quantity: true,
              reservedQuantity: true,
            },
          },
        },
      },
      reviews: {
        where: { status: ReviewStatus.APPROVED },
        select: {
          rating: true,
        },
      },
    };

    // 1. Flash Deals: Check if flash-sale collection has curated products, else active sale products
    const flashSaleCollection = this.prisma.collection?.findUnique
      ? await this.prisma.collection.findUnique({
        where: { slug: 'flash-sale', isActive: true },
        include: {
          products: {
            select: { productId: true },
            orderBy: [{ isPinned: 'desc' }, { sortOrder: 'asc' }],
          },
        },
      })
      : null;
    const flashPinnedIds =
      flashSaleCollection?.products.map((p) => p.productId) || [];

    const flashDealsPromise = this.prisma.product.findMany({
      where: {
        isActive: true,
        ...(flashPinnedIds.length > 0
          ? { id: { in: flashPinnedIds } }
          : {
            variants: {
              some: {
                isActive: true,
                salePrice: { not: null },
              },
            },
          }),
      },
      take: 12,
      include: publicInclude,
      orderBy: { createdAt: 'desc' },
    });

    // 2. Featured: Products with isFeatured: true
    const featuredPromise = this.prisma.product.findMany({
      where: {
        isActive: true,
        isFeatured: true,
      },
      take: 12,
      include: publicInclude,
      orderBy: { createdAt: 'desc' },
    });

    // 3. New Arrivals: Products ordered by createdAt desc
    const newArrivalsPromise = this.prisma.product.findMany({
      where: {
        isActive: true,
      },
      take: 12,
      include: publicInclude,
      orderBy: { createdAt: 'desc' },
    });

    // 4. Best Sellers: Top sold or high demand products
    const bestSellersPromise = (async () => {
      try {
        const topVariantGroups = await this.prisma.orderItem.groupBy({
          by: ['variantId'],
          _sum: { quantity: true },
          where: { variantId: { not: null } },
          orderBy: { _sum: { quantity: 'desc' } },
          take: 20,
        });

        const variantIds = topVariantGroups
          .map((g) => g.variantId)
          .filter((id): id is string => id !== null);

        if (variantIds.length > 0) {
          const variantsWithProduct = await this.prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            select: { productId: true },
          });

          const productIds = Array.from(
            new Set(variantsWithProduct.map((v) => v.productId)),
          ).slice(0, 12);

          if (productIds.length > 0) {
            const bestSellerProducts = await this.prisma.product.findMany({
              where: {
                id: { in: productIds },
                isActive: true,
              },
              include: publicInclude,
            });

            if (bestSellerProducts.length > 0) {
              return bestSellerProducts;
            }
          }
        }
      } catch (_err) {
        // Fallback to high demand or featured products if order history table is empty
      }

      // Fallback: active products ordered by createdAt
      return this.prisma.product.findMany({
        where: { isActive: true },
        take: 12,
        include: publicInclude,
        orderBy: { createdAt: 'desc' },
      });
    })();

    const [rawFlash, rawFeatured, rawNew, rawBest] = await Promise.all([
      flashDealsPromise,
      featuredPromise,
      newArrivalsPromise,
      bestSellersPromise,
    ]);

    const flashDeals = rawFlash
      .map((p) => this.mapProductToSummary(p))
      .filter(
        (p) =>
          p.salePrice !== null &&
          p.discountPercent !== null &&
          p.discountPercent !== undefined &&
          p.discountPercent > 0,
      )
      .sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));

    const featured = rawFeatured.map((p) => this.mapProductToSummary(p));
    const newArrivals = rawNew.map((p) => this.mapProductToSummary(p));
    const bestSellers = rawBest.map((p) => this.mapProductToSummary(p));

    return {
      flashDeals,
      featured,
      newArrivals,
      bestSellers,
    };
  }
}
