import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy',
  description: 'Same-day 2:00 PM IST cutoff, pincode delivery zones, time slots, and shop pickup details.',
};

export default function ShippingPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-5 text-sm leading-relaxed text-botanical-charcoal/90">
      <h1 className="font-serif text-display-md text-botanical">Shipping & Delivery Policy</h1>
      <h2 className="font-serif text-xl text-botanical pt-2">2:00 PM IST Same-Day Cutoff</h2>
      <p>
        Orders confirmed before 2:00 PM IST on open operating days are eligible for same-day delivery in open afternoon/evening time slots. Orders placed at or after 2:00 PM IST automatically move to the next available date and slot.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Pincode Charges & Shop Pickup</h2>
      <p>
        Delivery fees are calculated dynamically by pincode at checkout. Some outer zones are eligible for next-day delivery only. Shop Pickup from our studio is always free of charge.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Recipient Unavailability</h2>
      <p>
        Our rider will call the recipient upon arrival. If unreachable, blooms may be left safely with building reception/security or returned to the studio for redelivery at customer request.
      </p>
    </div>
  );
}
