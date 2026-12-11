import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms of service for Petal & Stem floral orders, seasonal stem substitutions, and event bookings.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-5 text-sm leading-relaxed text-botanical-charcoal/90">
      <h1 className="font-serif text-display-md text-botanical">Terms & Conditions</h1>
      <p>
        All bouquets are crafted from fresh, perishable natural stems. Minor variations in bloom shade, openness, and seasonal foliage may occur while preserving the palette, value, and stem count of your selected arrangement.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Pricing & Availability</h2>
      <p>
        All prices are listed in Indian Rupees (₹ INR). On high-demand dates such as Valentine’s Day and Mother’s Day, daily order caps and per-slot capacities apply to ensure fresh, punctual delivery.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Event & Wedding Enquiries</h2>
      <p>
        Custom wedding and event quotes depend on seasonal flower availability, venue access, and confirmed advance booking.
      </p>
    </div>
  );
}
