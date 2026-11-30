import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Role,
  ShipmentStatus,
  StockMovementType,
  type Prisma,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { TaxesService } from '../taxes/taxes.service.js';
import { resolveEffectiveSalePrice } from '../products/sale-pricing.util.js';
import { CouponsService } from '../coupons/coupons.service.js';
import type {
  CancelOrderDto,
  CreateAdminOrderDto,
  CreateOrderDto,
  OrderResponseDto,
  PaginatedOrdersResponseDto,
  QueryOrdersDto,
  UpdateOrderStatusDto,
} from './dto/index.js';

@Injectable()
export class OrdersService {
  private readonly idempotencyStore = new Map<
    string,
    { timestamp: number; promise?: Promise<OrderResponseDto>; result?: OrderResponseDto }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly auditLogsService: AuditLogsService,
    private readonly taxesService: TaxesService,
    private readonly couponsService: CouponsService,
  ) { }

  private readonly orderIncludes = {
    items: {
      include: {
        variant: {
          include: { image: true, product: true },
        },
      },
    },
    statusHistory: {
      include: {
        changedByUser: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' as const },
    },
    shipments: {
      orderBy: { createdAt: 'desc' as const },
    },
    payments: {
      orderBy: { createdAt: 'desc' as const },
    },
    refunds: {
      orderBy: { createdAt: 'desc' as const },
    },
    user: { select: { name: true, email: true } },
    couponUsage: {
      include: {
        coupon: { select: { code: true } },
      },
    },
  };

  /**
   * Generates a unique human-readable order number, e.g. AZ-2026-X8K2M9
   */
  private generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let randomPart = '';
    for (let i = 0; i < 6; i++) {
      randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `AZ-${year}-${randomPart}`;
  }

  /**
   * Helper to format variant attributes array into readable string
   */
  private formatAttributes(attributes: any[]): string {
    if (!attributes || attributes.length === 0) return '';
    return attributes
      .map((attrRel: any) => {
        const name = attrRel.attributeValue?.attribute?.name || '';
        const value = attrRel.attributeValue?.value || '';
        return name && value ? `${name}: ${value}` : value;
      })
      .filter(Boolean)
      .join(', ');
  }

  /**
   * Maps raw Prisma order with relations into typed OrderResponseDto
   */
  private mapOrder(order: any): OrderResponseDto {
    const items = (order.items || []).map((item: any) => {
      const thumbnailUrl =
        item.variant?.imageUrl ||
        item.variant?.image?.imageUrl ||
        item.variant?.product?.thumbnailUrl ||
        null;

      return {
        id: item.id,
        variantId: item.variantId,
        productTitle: item.productTitle,
        sku: item.sku,
        variantAttributes: item.variantAttributes,
        unitPrice: Number(item.unitPrice),
        quantity: item.quantity,
        totalPrice: Number(item.totalPrice),
        taxRate: Number(item.taxRate ?? 0),
        taxAmount: Number(item.taxAmount ?? 0),
        taxClassName: item.taxClassName ?? null,
        thumbnailUrl,
      };
    });

    const statusHistory = (order.statusHistory || []).map((h: any) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      notes: h.notes,
      changedByUserName: h.changedByUser?.name || null,
      createdAt: h.createdAt,
    }));

    const shipments = (order.shipments || []).map((s: any) => ({
      id: s.id,
      courierName: s.courierName,
      trackingNumber: s.trackingNumber || null,
      trackingUrl: s.trackingUrl || null,
      status: s.status,
      shippedAt: s.shippedAt || null,
      deliveredAt: s.deliveredAt || null,
      createdAt: s.createdAt,
    }));

    const payments = (order.payments || []).map((p: any) => ({
      id: p.id,
      method: p.method,
      status: p.status,
      amount: Number(p.amount),
      transactionRef: p.transactionRef || null,
      paidAt: p.paidAt || null,
      createdAt: p.createdAt,
    }));

    const refunds = (order.refunds || []).map((r: any) => ({
      id: r.id,
      amount: Number(r.amount),
      status: r.status,
      reason: r.reason,
      transactionRef: r.transactionRef || null,
      createdAt: r.createdAt,
    }));

    const primaryPayment = order.payments?.[0];
    const paymentMethod = primaryPayment?.method || null;

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      customerName: order.user?.name || undefined,
      customerEmail: order.user?.email || undefined,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      paymentMethod,
      shipmentStatus: order.shipmentStatus,
      subtotal: Number(order.subtotal),
      discountAmount: Number(order.discountAmount),
      shippingFee: Number(order.shippingFee),
      totalTaxAmount: Number(order.totalTaxAmount ?? 0),
      grandTotal: Number(order.grandTotal),
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      shippingStreet: order.shippingStreet,
      shippingCity: order.shippingCity,
      shippingState: order.shippingState,
      shippingThana: order.shippingThana,
      shippingDivisionId: order.shippingDivisionId,
      shippingDistrictId: order.shippingDistrictId,
      shippingThanaId: order.shippingThanaId,
      shippingPostalCode: order.shippingPostalCode,
      customerNotes: order.customerNotes,
      shippingMethodId: order.shippingMethodId || null,
      couponCode: order.couponUsage?.coupon?.code || null,
      items,
      statusHistory,
      shipments,
      payments,
      refunds,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  /**
   * Validates state transitions for OrderStatus
   */
  private validateStatusTransition(
    currentStatus: OrderStatus,
    newStatus: OrderStatus,
  ): void {
    if (currentStatus === newStatus) {
      return;
    }

    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.RETURNED],
      [OrderStatus.DELIVERED]: [OrderStatus.RETURNED],
      [OrderStatus.CANCELLED]: [],
      [OrderStatus.RETURNED]: [],
    };

    const allowed = validTransitions[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid order status transition from '${currentStatus}' to '${newStatus}'. Allowed transitions: ${allowed.join(', ') || 'None (Terminal state)'}`,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Customer Operations
  // ---------------------------------------------------------------------------

  /**
   * Transactional customer checkout order placement
   */
  async createOrder(
    userId: string,
    dto: CreateOrderDto,
    idempotencyKey?: string,
  ): Promise<OrderResponseDto> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    if (idempotencyKey && idempotencyKey.trim()) {
      const key = idempotencyKey.trim();
      const existing = this.idempotencyStore.get(key);
      const now = Date.now();
      if (existing && now - existing.timestamp < 30000) {
        if (existing.promise) {
          throw new ConflictException(
            'Checkout request already in progress with this idempotency key. Please wait.',
          );
        }
        if (existing.result) {
          return existing.result;
        }
      }
    }

    const orderPromise = this.executeCreateOrder(userId, dto, idempotencyKey);

    if (idempotencyKey && idempotencyKey.trim()) {
      const key = idempotencyKey.trim();
      this.idempotencyStore.set(key, { timestamp: Date.now(), promise: orderPromise });
      // Clean up older keys
      if (this.idempotencyStore.size > 1000) {
        const threshold = Date.now() - 60000;
        for (const [k, v] of this.idempotencyStore.entries()) {
          if (v.timestamp < threshold) this.idempotencyStore.delete(k);
        }
      }
    }

    try {
      const result = await orderPromise;
      if (idempotencyKey && idempotencyKey.trim()) {
        const key = idempotencyKey.trim();
        this.idempotencyStore.set(key, { timestamp: Date.now(), result });
      }
      return result;
    } catch (err) {
      if (idempotencyKey && idempotencyKey.trim()) {
        this.idempotencyStore.delete(idempotencyKey.trim());
      }
      throw err;
    }
  }

  private async executeCreateOrder(
    userId: string,
    dto: CreateOrderDto,
    idempotencyKey?: string,
  ): Promise<OrderResponseDto> {
    // Consolidate duplicate variant IDs if any
    const itemMap = new Map<string, number>();
    for (const item of dto.items) {
      const current = itemMap.get(item.variantId) || 0;
      itemMap.set(item.variantId, current + item.quantity);
    }

    const variantIds = Array.from(itemMap.keys());

    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch all requested variants with product and attribute details
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: true,
          image: true,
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
      });

      if (variants.length !== variantIds.length) {
        throw new NotFoundException(
          'One or more requested product variants were not found',
        );
      }

      let subtotal = 0;
      const orderItemsData: Array<{
        variantId: string;
        productTitle: string;
        sku: string;
        variantAttributes: string | null;
        unitPrice: number;
        quantity: number;
        totalPrice: number;
        taxRate: number;
        taxAmount: number;
        taxClassName: string | null;
      }> = [];

      for (const variant of variants) {
        if (!variant.isActive) {
          throw new BadRequestException(
            `Variant '${variant.sku}' is currently inactive`,
          );
        }

        const quantity = itemMap.get(variant.id) || 1;
        const effectiveSale = resolveEffectiveSalePrice(variant);
        const price =
          effectiveSale !== null ? effectiveSale : Number(variant.regularPrice);
        const totalPrice = Number((price * quantity).toFixed(2));
        subtotal += totalPrice;

        const variantAttributes =
          this.formatAttributes(variant.attributes) || null;

        const taxResolution = await this.taxesService.resolveEffectiveTaxClass({
          productId: variant.productId,
          categoryId: variant.product.categoryId ?? undefined,
        });

        const lineTax = this.taxesService.calculateLineItemTax(
          price,
          quantity,
          taxResolution.taxRate,
          taxResolution.taxClassName,
        );

        orderItemsData.push({
          variantId: variant.id,
          productTitle: variant.product.title,
          sku: variant.sku,
          variantAttributes,
          unitPrice: price,
          quantity,
          totalPrice,
          taxRate: lineTax.taxRate,
          taxAmount: lineTax.totalTax,
          taxClassName: lineTax.taxClassName,
        });
      }

      subtotal = Number(subtotal.toFixed(2));
      const totalTaxAmount = Number(
        orderItemsData.reduce((acc, item) => acc + item.taxAmount, 0).toFixed(2),
      );

      // Resolve shipping fee
      let shippingFee = 60.0;
      if (subtotal >= 100000) {
        shippingFee = 0.0;
      } else if (dto.shippingMethodId) {
        const method = await tx.shippingMethod.findUnique({
          where: { id: dto.shippingMethodId, isActive: true },
        });
        if (method) {
          shippingFee = Number(method.cost);
        }
      } else {
        const normalizedCity = dto.shippingCity?.trim().toLowerCase() || '';
        const isDhaka =
          !normalizedCity ||
          (normalizedCity.includes('dhaka') && !normalizedCity.includes('outside'));
        shippingFee = isDhaka ? 60.0 : 120.0;
      }

      // Resolve promotional coupon
      let discountAmount = 0.0;
      let couponToRecord: { id: string } | null = null;
      if (dto.couponCode && dto.couponCode.trim()) {
        const couponResult = await this.couponsService.validateAndCalculateDiscount(
          dto.couponCode,
          subtotal,
          userId,
          tx,
        );
        discountAmount = couponResult.discountAmount;
        couponToRecord = { id: couponResult.coupon.id };
      }

      const grandTotal = Math.max(
        0,
        Number((subtotal + shippingFee - discountAmount).toFixed(2)),
      );

      // 2. Generate unique order number
      let orderNumber = this.generateOrderNumber();
      let exists = await tx.order.findUnique({ where: { orderNumber } });
      while (exists) {
        orderNumber = this.generateOrderNumber();
        exists = await tx.order.findUnique({ where: { orderNumber } });
      }

      const paymentMethod = dto.paymentMethod || PaymentMethod.CASH_ON_DELIVERY;

      // Validate that the requested payment method is active in payment method settings
      const methodSetting = await tx.paymentMethodSetting.findUnique({
        where: { code: paymentMethod },
      });
      if (methodSetting && !methodSetting.isEnabled) {
        throw new BadRequestException(
          `Payment method '${methodSetting.name}' is currently disabled and unavailable.`,
        );
      }

      const paymentRef = dto.paymentReference?.trim() || null;
      let paymentNotes = 'Pending payment record';
      if (paymentMethod === PaymentMethod.MOBILE_BANKING) {
        paymentNotes = `Mobile Banking (bKash/Nagad) Pending Verification: ${paymentRef || 'No ref provided'}`;
      } else if (paymentMethod === PaymentMethod.CHECK_PAYMENT) {
        paymentNotes = `Check Payment pending clearing: ${paymentRef || 'Check details pending'}`;
      } else if (paymentMethod === PaymentMethod.BANK_TRANSFER) {
        paymentNotes = `Direct Bank Transfer pending wire deposit: ${paymentRef || 'Transaction ref pending'}`;
      } else if (paymentMethod === PaymentMethod.PAYSTATION) {
        paymentNotes = 'PayStation online payment pending initiation / gateway confirmation';
      } else if (paymentMethod === PaymentMethod.CASH_ON_DELIVERY) {
        paymentNotes = 'Initial Cash on Delivery pending courier collection';
      }

      // 3. Create the Order header and OrderItems
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          orderStatus: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          shipmentStatus: ShipmentStatus.UNFULFILLED,
          subtotal,
          discountAmount,
          shippingFee,
          totalTaxAmount,
          grandTotal,
          recipientName: dto.recipientName.trim(),
          recipientPhone: dto.recipientPhone.trim(),
          shippingStreet: dto.shippingStreet.trim(),
          shippingCity: dto.shippingCity.trim(),
          shippingState: dto.shippingState?.trim() || null,
          shippingThana: dto.shippingThana?.trim() || null,
          shippingDivisionId: dto.shippingDivisionId ?? null,
          shippingDistrictId: dto.shippingDistrictId ?? null,
          shippingThanaId: dto.shippingThanaId ?? null,
          shippingPostalCode: dto.shippingPostalCode.trim(),
          customerNotes: dto.customerNotes?.trim() || null,
          shippingMethodId: dto.shippingMethodId || null,
          items: {
            create: orderItemsData,
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PENDING,
              notes: 'Order placed by customer',
              changedByUserId: userId,
            },
          },
          payments: {
            create: {
              method: paymentMethod,
              status: PaymentStatus.PENDING,
              amount: grandTotal,
              currency: 'BDT',
              transactionRef: paymentRef,
              idempotencyKey: idempotencyKey || null,
              notes: paymentNotes,
            },
          },
        },
      });

      // 4. Record coupon usage if discount was applied
      if (couponToRecord && discountAmount > 0) {
        await this.couponsService.recordUsage(
          couponToRecord.id,
          createdOrder.id,
          userId,
          discountAmount,
          tx,
        );
      }

      // 5. Reserve inventory for all items in the order
      for (const item of orderItemsData) {
        await this.inventoryService.reserveStock(
          item.variantId,
          item.quantity,
          createdOrder.id,
          tx,
        );
      }

      // 6. Query complete order with relations to return
      const fullOrder = await tx.order.findUniqueOrThrow({
        where: { id: createdOrder.id },
        include: this.orderIncludes,
      });

      return this.mapOrder(fullOrder);
    });
  }

  /**
   * Administrative order placement (Manual / Phone / Walk-in / Direct order creation)
   */
  async createAdminOrder(
    adminUserId: string,
    dto: CreateAdminOrderDto,
  ): Promise<OrderResponseDto> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    // Consolidate duplicate variant IDs if any
    const itemMap = new Map<string, { quantity: number; unitPrice?: number }>();
    for (const item of dto.items) {
      const existing = itemMap.get(item.variantId);
      if (existing) {
        existing.quantity += item.quantity;
        if (item.unitPrice !== undefined) existing.unitPrice = item.unitPrice;
      } else {
        itemMap.set(item.variantId, { quantity: item.quantity, unitPrice: item.unitPrice });
      }
    }

    const variantIds = Array.from(itemMap.keys());

    return this.prisma.$transaction(async (tx) => {
      // 1. Determine customer user
      let customerUserId = dto.userId;
      if (customerUserId) {
        const userExists = await tx.user.findUnique({ where: { id: customerUserId } });
        if (!userExists) {
          throw new NotFoundException(`Customer with ID '${customerUserId}' not found`);
        }
      } else if (dto.customerEmail) {
        const normalizedEmail = dto.customerEmail.toLowerCase().trim();
        const existingUser = await tx.user.findUnique({ where: { email: normalizedEmail } });
        if (existingUser) {
          customerUserId = existingUser.id;
        } else {
          const randomHash = await argon2.hash(Math.random().toString(36) + 'Az@2026!', {
            type: argon2.argon2id,
          });
          const newUser = await tx.user.create({
            data: {
              email: normalizedEmail,
              name: dto.recipientName.trim(),
              phone: dto.recipientPhone.trim(),
              passwordHash: randomHash,
              role: Role.CUSTOMER,
              isActive: true,
            },
          });
          customerUserId = newUser.id;
        }
      } else {
        customerUserId = adminUserId;
      }

      // 2. Fetch all requested variants with product and attribute details
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: true,
          image: true,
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
      });

      if (variants.length !== variantIds.length) {
        throw new NotFoundException('One or more requested product variants were not found');
      }

      let subtotal = 0;
      const orderItemsData: Array<{
        variantId: string;
        productTitle: string;
        sku: string;
        variantAttributes: string | null;
        unitPrice: number;
        quantity: number;
        totalPrice: number;
        taxRate: number;
        taxAmount: number;
        taxClassName: string | null;
      }> = [];

      for (const variant of variants) {
        if (!variant.isActive) {
          throw new BadRequestException(`Variant '${variant.sku}' is currently inactive`);
        }

        const itemConf = itemMap.get(variant.id)!;
        const quantity = itemConf.quantity;
        const effectiveSale = resolveEffectiveSalePrice(variant);
        const price =
          itemConf.unitPrice !== undefined && itemConf.unitPrice >= 0
            ? Number(itemConf.unitPrice)
            : effectiveSale !== null
              ? effectiveSale
              : Number(variant.regularPrice);
        const totalPrice = price * quantity;
        subtotal += totalPrice;

        const variantAttributes = this.formatAttributes(variant.attributes) || null;

        const taxResolution = await this.taxesService.resolveEffectiveTaxClass({
          productId: variant.productId,
          categoryId: variant.product.categoryId ?? undefined,
        });

        const lineTax = this.taxesService.calculateLineItemTax(
          price,
          quantity,
          taxResolution.taxRate,
          taxResolution.taxClassName,
        );

        orderItemsData.push({
          variantId: variant.id,
          productTitle: variant.product.title,
          sku: variant.sku,
          variantAttributes,
          unitPrice: price,
          quantity,
          totalPrice,
          taxRate: lineTax.taxRate,
          taxAmount: lineTax.totalTax,
          taxClassName: lineTax.taxClassName,
        });
      }

      const totalTaxAmount = Number(
        orderItemsData.reduce((acc, item) => acc + item.taxAmount, 0).toFixed(2),
      );

      const shippingFee = dto.shippingFee !== undefined ? Number(dto.shippingFee) : 60.0;
      const discountAmount = dto.discountAmount !== undefined ? Number(dto.discountAmount) : 0.0;
      const grandTotal = Math.max(0, subtotal + shippingFee - discountAmount);

      const targetOrderStatus = dto.orderStatus || OrderStatus.CONFIRMED;
      const targetPaymentStatus = dto.paymentStatus || PaymentStatus.PENDING;
      const targetPaymentMethod = dto.paymentMethod || PaymentMethod.CASH_ON_DELIVERY;

      // 3. Generate unique order number
      let orderNumber = this.generateOrderNumber();
      let exists = await tx.order.findUnique({ where: { orderNumber } });
      while (exists) {
        orderNumber = this.generateOrderNumber();
        exists = await tx.order.findUnique({ where: { orderNumber } });
      }

      // 4. Create Order
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: customerUserId,
          orderStatus: targetOrderStatus,
          paymentStatus: targetPaymentStatus,
          shipmentStatus: ShipmentStatus.UNFULFILLED,
          subtotal,
          discountAmount,
          shippingFee,
          totalTaxAmount,
          grandTotal,
          recipientName: dto.recipientName.trim(),
          recipientPhone: dto.recipientPhone.trim(),
          shippingStreet: dto.shippingStreet.trim(),
          shippingCity: dto.shippingCity.trim(),
          shippingState: dto.shippingState?.trim() || null,
          shippingPostalCode: dto.shippingPostalCode.trim(),
          customerNotes: dto.customerNotes?.trim() || null,
          items: {
            create: orderItemsData,
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: targetOrderStatus,
              notes: dto.adminNotes?.trim() || 'Order created manually by administrator',
              changedByUserId: adminUserId,
            },
          },
          payments: {
            create: {
              method: targetPaymentMethod,
              status: targetPaymentStatus,
              amount: grandTotal,
              currency: 'BDT',
              transactionRef: dto.paymentRef?.trim() || null,
              paidAt: targetPaymentStatus === PaymentStatus.PAID ? new Date() : null,
              notes: 'Initial payment record from admin order creation',
            },
          },
        },
      });

      // 5. Reserve inventory
      for (const item of orderItemsData) {
        await this.inventoryService.reserveStock(
          item.variantId,
          item.quantity,
          createdOrder.id,
          tx,
        );
      }

      // 6. Log audit entry
      await this.auditLogsService.log({
        userId: adminUserId,
        action: 'ORDER_CREATE',
        entityType: 'Order',
        entityId: createdOrder.id,
        newValues: {
          orderNumber: createdOrder.orderNumber,
          grandTotal,
          recipientName: dto.recipientName,
          orderStatus: targetOrderStatus,
          paymentStatus: targetPaymentStatus,
        },
      });

      // 7. Return complete order
      const fullOrder = await tx.order.findUniqueOrThrow({
        where: { id: createdOrder.id },
        include: this.orderIncludes,
      });

      return this.mapOrder(fullOrder);
    });
  }

  /**
   * Retrieve paginated order history for authenticated customer
   */
  async getCustomerOrders(
    userId: string,
    query: QueryOrdersDto,
  ): Promise<PaginatedOrdersResponseDto> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.max(1, Math.min(100, query.limit || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { userId };

    if (query.orderStatus) {
      where.orderStatus = query.orderStatus;
    }
    if (query.paymentStatus) {
      where.paymentStatus = query.paymentStatus;
    }
    if (query.shipmentStatus) {
      where.shipmentStatus = query.shipmentStatus;
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: this.orderIncludes,
      }),
    ]);

    return {
      data: orders.map((o) => this.mapOrder(o)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Retrieve single order details for authenticated customer
   */
  async getCustomerOrderById(
    userId: string,
    orderId: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: this.orderIncludes,
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${orderId}' not found`);
    }

    return this.mapOrder(order);
  }

  /**
   * Customer cancellation of an order in PENDING status
   */
  async cancelCustomerOrder(
    userId: string,
    orderId: string,
    dto: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${orderId}' not found`);
    }

    if (order.orderStatus !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `Order cannot be cancelled because its current status is '${order.orderStatus}'. Only PENDING orders can be cancelled by the customer.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Release reserved stock for each variant
      for (const item of order.items) {
        if (item.variantId) {
          await this.inventoryService.releaseReservedStock(
            item.variantId,
            item.quantity,
            order.id,
            tx,
          );
        }
      }

      // 2. Update order status to CANCELLED
      await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: OrderStatus.CANCELLED,
          statusHistory: {
            create: {
              fromStatus: OrderStatus.PENDING,
              toStatus: OrderStatus.CANCELLED,
              notes: dto.reason?.trim() || 'Cancelled by customer',
              changedByUserId: userId,
            },
          },
        },
      });

      const updated = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: this.orderIncludes,
      });

      return this.mapOrder(updated);
    });
  }

  // ---------------------------------------------------------------------------
  // Administrative Operations
  // ---------------------------------------------------------------------------

  /**
   * Administrative paginated query with search, status filters, and date range
   */
  async getAdminOrders(
    query: QueryOrdersDto,
  ): Promise<PaginatedOrdersResponseDto> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.max(1, Math.min(100, query.limit || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (query.orderStatus) {
      where.orderStatus = query.orderStatus;
    }
    if (query.paymentStatus) {
      where.paymentStatus = query.paymentStatus;
    }
    if (query.shipmentStatus) {
      where.shipmentStatus = query.shipmentStatus;
    }

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { orderNumber: { contains: term, mode: 'insensitive' } },
        { recipientName: { contains: term, mode: 'insensitive' } },
        { recipientPhone: { contains: term, mode: 'insensitive' } },
        { user: { name: { contains: term, mode: 'insensitive' } } },
        { user: { email: { contains: term, mode: 'insensitive' } } },
      ];
    }

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) {
        where.createdAt.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.createdAt.lte = new Date(query.dateTo);
      }
    }

    let orderBy: Prisma.OrderOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sortBy === 'grandTotal') {
      orderBy = { grandTotal: query.sortOrder || 'desc' };
    } else if (query.sortBy === 'orderNumber') {
      orderBy = { orderNumber: query.sortOrder || 'asc' };
    } else {
      orderBy = { createdAt: query.sortOrder || 'desc' };
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: this.orderIncludes,
      }),
    ]);

    return {
      data: orders.map((o) => this.mapOrder(o)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Retrieve full order details by ID for administrative view
   */
  async getAdminOrderById(orderId: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: this.orderIncludes,
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${orderId}' not found`);
    }

    return this.mapOrder(order);
  }

  /**
   * Administrative status transition with validation and stock coupling
   */
  async updateOrderStatus(
    orderId: string,
    dto: UpdateOrderStatusDto,
    adminUserId?: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${orderId}' not found`);
    }

    const prevOrderStatus = order.orderStatus;
    const targetOrderStatus = dto.orderStatus;

    if (targetOrderStatus && targetOrderStatus !== prevOrderStatus) {
      this.validateStatusTransition(prevOrderStatus, targetOrderStatus);
    }

    return this.prisma.$transaction(async (tx) => {
      const updateData: Prisma.OrderUpdateInput = {};
      let orderStatusChanged = false;

      if (targetOrderStatus && targetOrderStatus !== prevOrderStatus) {
        updateData.orderStatus = targetOrderStatus;
        orderStatusChanged = true;

        // Stock coupling based on transition target
        if (targetOrderStatus === OrderStatus.SHIPPED) {
          // Fulfill reserved stock: decrement both physical quantity & reserved quantity
          for (const item of order.items) {
            if (item.variantId) {
              await this.inventoryService.fulfillReservedStock(
                item.variantId,
                item.quantity,
                order.id,
                tx,
              );
            }
          }
          if (
            order.shipmentStatus === ShipmentStatus.UNFULFILLED ||
            order.shipmentStatus === ShipmentStatus.PREPARING
          ) {
            updateData.shipmentStatus = ShipmentStatus.DISPATCHED;
          }
        } else if (targetOrderStatus === OrderStatus.CANCELLED) {
          // Release reserved stock back to available warehouse balance
          for (const item of order.items) {
            if (item.variantId) {
              await this.inventoryService.releaseReservedStock(
                item.variantId,
                item.quantity,
                order.id,
                tx,
              );
            }
          }
        } else if (targetOrderStatus === OrderStatus.DELIVERED) {
          updateData.shipmentStatus = ShipmentStatus.DELIVERED;
        } else if (targetOrderStatus === OrderStatus.RETURNED) {
          // If returned after delivery/shipment, replenish warehouse stock
          for (const item of order.items) {
            if (item.variantId) {
              await this.inventoryService.restoreStock(
                item.variantId,
                item.quantity,
                StockMovementType.RETURN_RESTORE,
                order.id,
                tx,
              );
            }
          }
          updateData.shipmentStatus = ShipmentStatus.RETURNED;
        }

        // Add history log for order status transition
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: prevOrderStatus,
            toStatus: targetOrderStatus,
            notes: dto.notes?.trim() || null,
            changedByUserId: adminUserId || null,
          },
        });
      }

      if (dto.paymentStatus && dto.paymentStatus !== order.paymentStatus) {
        updateData.paymentStatus = dto.paymentStatus;
      }

      if (dto.shipmentStatus && dto.shipmentStatus !== order.shipmentStatus) {
        updateData.shipmentStatus = dto.shipmentStatus;
      }

      if (Object.keys(updateData).length > 0) {
        await tx.order.update({
          where: { id: order.id },
          data: updateData,
        });

        await this.auditLogsService.log({
          userId: adminUserId || null,
          action: 'ORDER_STATUS_UPDATE',
          entityType: 'Order',
          entityId: order.id,
          oldValues: {
            orderStatus: prevOrderStatus,
            paymentStatus: order.paymentStatus,
            shipmentStatus: order.shipmentStatus,
          },
          newValues: updateData,
        });
      }

      const fullUpdated = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: this.orderIncludes,
      });

      return this.mapOrder(fullUpdated);
    });
  }
}
