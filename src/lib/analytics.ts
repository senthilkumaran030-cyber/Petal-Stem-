'use client';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export interface Ga4Item {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity?: number;
}

function emitGa4(eventName: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

export function trackViewItem(item: Ga4Item) {
  emitGa4('view_item', {
    currency: 'INR',
    value: item.price,
    items: [item],
  });
}

export function trackAddToCart(item: Ga4Item) {
  emitGa4('add_to_cart', {
    currency: 'INR',
    value: item.price * (item.quantity ?? 1),
    items: [item],
  });
}

export function trackBeginCheckout(items: Ga4Item[], valueInr: number, coupon?: string | null) {
  emitGa4('begin_checkout', {
    currency: 'INR',
    value: valueInr,
    coupon: coupon || undefined,
    items,
  });
}

export function trackPurchase(params: {
  transactionId: string;
  valueInr: number;
  shippingInr: number;
  coupon?: string | null;
  items: Ga4Item[];
}) {
  emitGa4('purchase', {
    transaction_id: params.transactionId,
    currency: 'INR',
    value: params.valueInr,
    shipping: params.shippingInr,
    coupon: params.coupon || undefined,
    items: params.items,
  });
}
