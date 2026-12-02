import React from "react";
import { Metadata } from "next";
import { StorefrontShell } from "../../../components/Shell/StorefrontShell";
import { ProductCatalogView } from "../../../components/Catalog/ProductCatalogView";
import { apiClient } from "../../../lib/api-client";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
}

function formatBrandSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  let brandName = formatBrandSlug(slug);
  let brandDescription = `Shop authentic ${brandName} products with official warranty and fast delivery across Bangladesh at A to Z Ecommerce.`;

  try {
    const brand = await apiClient.get<any>(`/brands/${encodeURIComponent(slug)}`, {
      skipAuth: true,
    });
    if (brand?.name) {
      brandName = brand.name;
      if (brand.description) {
        brandDescription = brand.description;
      }
    }
  } catch {
    // Fallback to formatted slug
  }

  return {
    title: `${brandName} Official Products & Prices in Bangladesh | A to Z Ecommerce`,
    description: brandDescription,
  };
}

export default async function BrandPage({ params }: BrandPageProps) {
  const { slug } = await params;

  let brandData: any = null;
  try {
    brandData = await apiClient.get<any>(`/brands/${encodeURIComponent(slug)}`, {
      skipAuth: true,
    });
  } catch {
    // Fallback to formatted slug if backend is unavailable
  }

  const brandName = brandData?.name || formatBrandSlug(slug);
  const brandDescription =
    brandData?.description ||
    `Explore genuine ${brandName} products with direct manufacturer warranty and nationwide delivery across Bangladesh.`;

  return (
    <StorefrontShell>
      <ProductCatalogView
        brandScope={slug}
        title={brandName}
        subtitle={brandDescription}
        showHeroBanner={false}
        showCategoryPills={true}
      />
    </StorefrontShell>
  );
}

