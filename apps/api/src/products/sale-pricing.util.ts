/**
 * Shared helpers for percentage-based and scheduled variant sale pricing.
 */

export interface VariantSalePricingFields {
  regularPrice: number | string | { toString(): string };
  salePrice?: number | string | { toString(): string } | null;
  salePercentage?: number | string | { toString(): string } | null;
  saleStartAt?: Date | string | null;
  saleEndAt?: Date | string | null;
}

/**
 * Checks whether a scheduled sale window is currently active.
 * - If both start and end are null/undefined, the sale is always active.
 * - If start is set, current time must be >= start.
 * - If end is set, current time must be <= end.
 */
export function isSaleActive(
  saleStartAt?: Date | string | null,
  saleEndAt?: Date | string | null,
  now: Date = new Date(),
): boolean {
  const nowMs = now.getTime();
  if (saleStartAt) {
    const startMs = new Date(saleStartAt).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) {
      return false;
    }
  }
  if (saleEndAt) {
    const endMs = new Date(saleEndAt).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) {
      return false;
    }
  }
  return true;
}

/**
 * Computes a rounded 2-decimal sale price from regularPrice and salePercentage.
 */
export function calculateSalePriceFromPercentage(
  regularPrice: number,
  salePercentage?: number | null,
): number | null {
  if (
    salePercentage === undefined ||
    salePercentage === null ||
    Number.isNaN(salePercentage) ||
    salePercentage <= 0 ||
    salePercentage >= 100 ||
    regularPrice <= 0
  ) {
    return null;
  }
  const discounted = regularPrice * (1 - salePercentage / 100);
  const rounded = Math.round(discounted * 100) / 100;
  return rounded > 0 && rounded < regularPrice ? rounded : null;
}

/**
 * Computes a rounded 2-decimal sale percentage from regularPrice and a legacy salePrice.
 */
export function calculateSalePercentageFromPrice(
  regularPrice: number,
  salePrice?: number | null,
): number | null {
  if (
    salePrice === undefined ||
    salePrice === null ||
    Number.isNaN(salePrice) ||
    regularPrice <= 0 ||
    salePrice <= 0 ||
    salePrice >= regularPrice
  ) {
    return null;
  }
  const pct = ((regularPrice - salePrice) / regularPrice) * 100;
  const rounded = Math.round(pct * 100) / 100;
  return rounded > 0 && rounded < 100 ? rounded : null;
}

/**
 * Resolves the effective sale price for a variant at `now`.
 * Returns `null` if no valid sale is configured or if the schedule is outside its window.
 */
export function resolveEffectiveSalePrice(
  variant: VariantSalePricingFields,
  now: Date = new Date(),
): number | null {
  const regPrice = Number(variant.regularPrice);
  if (!Number.isFinite(regPrice) || regPrice <= 0) {
    return null;
  }

  if (!isSaleActive(variant.saleStartAt, variant.saleEndAt, now)) {
    return null;
  }

  if (variant.salePercentage !== undefined && variant.salePercentage !== null) {
    return calculateSalePriceFromPercentage(regPrice, Number(variant.salePercentage));
  }

  if (variant.salePrice !== undefined && variant.salePrice !== null) {
    const slPrice = Number(variant.salePrice);
    return Number.isFinite(slPrice) && slPrice > 0 && slPrice < regPrice ? slPrice : null;
  }

  return null;
}

