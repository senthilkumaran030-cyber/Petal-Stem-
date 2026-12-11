'use client';

import React from 'react';
import Link from 'next/link';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-rose-deep">Something Went Wrong</p>
      <h1 className="font-serif text-display-md text-botanical">We Hit a Brief Stem Snag</h1>
      <p className="text-sm text-botanical-charcoal/85">
        An unexpected error occurred while loading this page. Your cart is safely saved.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium"
        >
          Try Again
        </button>
        <Link href="/" className="min-h-[44px] px-6 rounded-pill bg-white border border-beige-border text-botanical text-sm font-medium inline-flex items-center">
          Go Home
        </Link>
      </div>
    </div>
  );
}
