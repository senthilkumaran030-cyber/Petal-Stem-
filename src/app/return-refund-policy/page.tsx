import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Return & Refund Policy',
  description: 'Quality assurance, damaged bloom replacements, and cancellation rules for fresh flowers.',
};

export default function ReturnRefundPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-5 text-sm leading-relaxed text-botanical-charcoal/90">
      <h1 className="font-serif text-display-md text-botanical">Return & Refund Policy</h1>
      <p>
        Because fresh flowers are delicate and crafted to order, we cannot accept standard returns after delivery. However, if any bouquet arrives wilted or damaged in transit, please share a photo within 12 hours of delivery and we will gladly send a fresh replacement or issue a full refund.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Order Cancellations</h2>
      <p>
        Orders cancelled at least 12 hours before the scheduled delivery window qualify for a full refund or studio credit. Once flowers are conditioned and arranged for dispatch, cancellations cannot be refunded.
      </p>
    </div>
  );
}
