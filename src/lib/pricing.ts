import type { DiscountCode, FulfillmentType, PincodeRule, Product } from './types';

export interface PricedLineItem {
  product_id: string;
  product_name: string;
  size_label: string;
  unit_price_inr: number;
  quantity: number;
  gift_note: string;
}

export interface DiscountEvaluation {
  valid: boolean;
  code: string | null;
  discountInr: number;
  reason: string | null;
}

export function evaluateDiscountCode(
  discount: DiscountCode | null,
  subtotalInr: number,
  now: Date = new Date()
): DiscountEvaluation {
  if (!discount) {
    return { valid: false, code: null, discountInr: 0, reason: 'Invalid or unknown discount code.' };
  }
  if (!discount.active) {
    return { valid: false, code: discount.code, discountInr: 0, reason: 'This promo code is currently inactive.' };
  }
  if (discount.expires_at && new Date(discount.expires_at).getTime() < now.getTime()) {
    return { valid: false, code: discount.code, discountInr: 0, reason: 'This promo code has expired.' };
  }
  if (discount.used_count >= discount.max_uses) {
    return { valid: false, code: discount.code, discountInr: 0, reason: 'This promo code has reached its usage limit.' };
  }
  if (subtotalInr < discount.min_order_inr) {
    return {
      valid: false,
      code: discount.code,
      discountInr: 0,
      reason: `Minimum order of ₹${discount.min_order_inr.toLocaleString('en-IN')} required for ${discount.code}.`,
    };
  }

  const rawDiscount =
    discount.discount_type === 'percent'
      ? Math.round((subtotalInr * discount.value) / 100)
      : discount.value;

  const discountInr = Math.min(subtotalInr, Math.max(0, rawDiscount));

  return {
    valid: true,
    code: discount.code,
    discountInr,
    reason: null,
  };
}

export function computeServerOrderTotals(params: {
  items: { product_id: string; size_label: string; quantity: number; gift_note?: string }[];
  productsById: Map<string, Product>;
  fulfillmentType: FulfillmentType;
  pincodeRule: PincodeRule | null;
  discount: DiscountCode | null;
  discountCodeRequested?: string | null;
}): {
  pricedItems: PricedLineItem[];
  subtotalInr: number;
  discountInr: number;
  deliveryChargeInr: number;
  totalInr: number;
  appliedCode: string | null;
  discountError: string | null;
} {
  const pricedItems: PricedLineItem[] = [];
  let subtotalInr = 0;

  for (const item of params.items) {
    const product = params.productsById.get(item.product_id);
    if (!product) {
      throw new Error(`Product not found: ${item.product_id}`);
    }
    if (!product.is_available || product.stock_count < item.quantity) {
      throw new Error(`"${product.name}" does not have enough stock available.`);
    }
    const variant = product.variants.find((v) => v.size_label === item.size_label);
    if (!variant) {
      throw new Error(`Size "${item.size_label}" is unavailable for "${product.name}".`);
    }
    subtotalInr += variant.price_inr * item.quantity;
    pricedItems.push({
      product_id: product.id,
      product_name: product.name,
      size_label: variant.size_label,
      unit_price_inr: variant.price_inr,
      quantity: item.quantity,
      gift_note: (item.gift_note ?? '').slice(0, 240),
    });
  }

  let discountInr = 0;
  let appliedCode: string | null = null;
  let discountError: string | null = null;

  if (params.discountCodeRequested && params.discountCodeRequested.trim().length > 0) {
    const ev = evaluateDiscountCode(params.discount, subtotalInr);
    if (ev.valid) {
      discountInr = ev.discountInr;
      appliedCode = ev.code;
    } else {
      discountError = ev.reason;
    }
  }

  const deliveryChargeInr =
    params.fulfillmentType === 'pickup'
      ? 0
      : params.pincodeRule?.serviceable
        ? params.pincodeRule.delivery_charge_inr
        : 0;

  const totalInr = Math.max(0, subtotalInr - discountInr + deliveryChargeInr);

  return {
    pricedItems,
    subtotalInr,
    discountInr,
    deliveryChargeInr,
    totalInr,
    appliedCode,
    discountError,
  };
}
