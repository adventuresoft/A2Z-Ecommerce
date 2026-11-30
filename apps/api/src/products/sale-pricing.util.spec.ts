import { describe, expect, it } from 'vitest';
import {
  calculateSalePercentageFromPrice,
  calculateSalePriceFromPercentage,
  isSaleActive,
  resolveEffectiveSalePrice,
} from './sale-pricing.util.js';

describe('sale-pricing.util', () => {
  it('calculates rounded 2-decimal sale price from percentage', () => {
    expect(calculateSalePriceFromPercentage(100, 15)).toBe(85);
    expect(calculateSalePriceFromPercentage(99.99, 12.5)).toBe(87.49);
    expect(calculateSalePriceFromPercentage(100, 0)).toBeNull();
    expect(calculateSalePriceFromPercentage(100, 100)).toBeNull();
    expect(calculateSalePriceFromPercentage(100, null)).toBeNull();
  });

  it('calculates rounded 2-decimal percentage from legacy salePrice', () => {
    expect(calculateSalePercentageFromPrice(100, 85)).toBe(15);
    expect(calculateSalePercentageFromPrice(200, 175)).toBe(12.5);
    expect(calculateSalePercentageFromPrice(100, 100)).toBeNull();
    expect(calculateSalePercentageFromPrice(100, 120)).toBeNull();
  });

  it('checks schedule windows accurately', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');
    expect(isSaleActive(null, null, now)).toBe(true);
    expect(isSaleActive('2026-11-30T10:00:00.000Z', '2026-11-30T14:00:00.000Z', now)).toBe(true);
    expect(isSaleActive('2026-11-30T13:00:00.000Z', null, now)).toBe(false);
    expect(isSaleActive(null, '2026-11-30T11:59:59.000Z', now)).toBe(false);
  });

  it('resolves effective sale price respecting percentage and schedule', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');

    // Active indefinitely when no time frame is set
    expect(
      resolveEffectiveSalePrice(
        { regularPrice: 200, salePercentage: 10, saleStartAt: null, saleEndAt: null },
        now,
      ),
    ).toBe(180);

    // Active within window
    expect(
      resolveEffectiveSalePrice(
        {
          regularPrice: 200,
          salePercentage: 10,
          saleStartAt: '2026-11-30T00:00:00.000Z',
          saleEndAt: '2026-11-30T23:59:59.000Z',
        },
        now,
      ),
    ).toBe(180);

    // Expired after saleEndAt
    expect(
      resolveEffectiveSalePrice(
        {
          regularPrice: 200,
          salePercentage: 10,
          saleStartAt: null,
          saleEndAt: '2026-11-30T11:00:00.000Z',
        },
        now,
      ),
    ).toBeNull();

    // Not started yet
    expect(
      resolveEffectiveSalePrice(
        {
          regularPrice: 200,
          salePercentage: 10,
          saleStartAt: '2026-11-30T15:00:00.000Z',
          saleEndAt: null,
        },
        now,
      ),
    ).toBeNull();
  });
});

