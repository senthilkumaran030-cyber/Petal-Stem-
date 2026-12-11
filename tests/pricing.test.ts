import { describe, expect, it } from 'vitest';
import { computeServerOrderTotals, evaluateDiscountCode } from '@/lib/pricing';
import type { DiscountCode, PincodeRule, Product } from '@/lib/types';

const SAMPLE_PRODUCT: Product = {
  id: 'prod-01',
  category_id: 'cat-fresh-bouquets',
  name: 'Blush Peony Cloud',
  slug: 'blush-peony-cloud',
  description: 'Peonies',
  flower_type: 'Peony',
  occasions: ['Anniversary'],
  images: [],
  has_placeholder_image: false,
  placeholder_label: null,
  stock_count: 10,
  is_available: true,
  is_bestseller: true,
  is_seasonal: true,
  is_demo: true,
  popularity_score: 98,
  created_at: '2026-12-01T00:00:00Z',
  variants: [
    { id: 'v1', product_id: 'prod-01', size_label: 'Small', price_inr: 1699, stem_count: 5, sort_order: 1 },
    { id: 'v2', product_id: 'prod-01', size_label: 'Medium', price_inr: 2499, stem_count: 9, sort_order: 2 },
  ],
};

const PERCENT_CODE: DiscountCode = {
  code: 'BLOOM10',
  discount_type: 'percent',
  value: 10,
  min_order_inr: 999,
  max_uses: 100,
  used_count: 10,
  expires_at: '2027-12-31T23:59:59+05:30',
  active: true,
  description: '10% off',
};

const PINCODE: PincodeRule = {
  code: '560038',
  area_name: 'Indiranagar',
  serviceable: true,
  delivery_charge_inr: 49,
  same_day_eligible: true,
};

describe('Server Pricing & Discount Validation', () => {
  it('recomputes subtotal, discount, delivery charge and total strictly server-side', () => {
    const map = new Map([[SAMPLE_PRODUCT.id, SAMPLE_PRODUCT]]);
    const res = computeServerOrderTotals({
      items: [{ product_id: 'prod-01', size_label: 'Medium', quantity: 2 }],
      productsById: map,
      fulfillmentType: 'delivery',
      pincodeRule: PINCODE,
      discount: PERCENT_CODE,
      discountCodeRequested: 'BLOOM10',
    });

    expect(res.subtotalInr).toBe(4998);
    expect(res.discountInr).toBe(500);
    expect(res.deliveryChargeInr).toBe(49);
    expect(res.totalInr).toBe(4547);
  });

  it('rejects expired or min-order-failing discount codes', () => {
    const expired = evaluateDiscountCode(
      { ...PERCENT_CODE, expires_at: '2025-01-01T00:00:00Z' },
      2000,
      new Date('2026-12-10T00:00:00Z')
    );
    expect(expired.valid).toBe(false);

    const belowMin = evaluateDiscountCode(PERCENT_CODE, 500, new Date('2026-12-10T00:00:00Z'));
    expect(belowMin.valid).toBe(false);
  });
});
