import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">404 · Page Not Found</p>
      <h1 className="font-serif text-display-lg text-botanical">This Petal Has Drifted Away</h1>
      <p className="text-sm sm:text-base text-botanical-charcoal/85">
        The bouquet or page you are looking for isn’t here anymore. Let’s take you back to our fresh seasonal blooms.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/" className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center">
          Return Home
        </Link>
        <Link href="/shop" className="min-h-[44px] px-6 rounded-pill bg-white border border-beige-border text-botanical text-sm font-medium inline-flex items-center">
          Browse Shop
        </Link>
      </div>
    </div>
  );
}
