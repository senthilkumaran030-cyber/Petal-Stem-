'use client';

import { useEffect, useRef } from 'react';
import { trackPurchase } from '@/lib/analytics';
import type { Order } from '@/lib/types';

export function PurchaseAnalyticsBeacon({ order }: { order: Order }) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current || order.payment_status !== 'paid') return;
    fired.current = true;
    trackPurchase({
      transactionId: order.order_number,
      valueInr: order.total_inr,
      shippingInr: order.delivery_charge_inr,
      coupon: order.discount_code,
      items: (order.items ?? []).map((it) => ({
        item_id: it.product_id,
        item_name: it.product_name,
        item_variant: it.size_label,
        price: it.unit_price_inr,
        quantity: it.quantity,
      })),
    });
  }, [order]);

  return null;
}
