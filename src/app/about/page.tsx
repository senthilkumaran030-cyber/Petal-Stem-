import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { NeutralPhotoPlaceholder } from '@/components/ui/BotanicalAccents';

export const metadata: Metadata = {
  title: 'About Us | Meera Nair & Petal & Stem',
  description:
    'Discover the six-year story of Petal & Stem, our neighbourhood floristry studio founded by Meera Nair, and our commitment to fresh morning blooms.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-5">
          <div className="rounded-card overflow-hidden border border-beige-border aspect-[4/5]">
            <NeutralPhotoPlaceholder
              label="Meera Nair & Studio Workbench (Client portrait to be supplied)"
              className="h-full w-full"
            />
          </div>
        </div>
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Our Story</p>
          <h1 className="font-serif text-display-lg text-botanical">Six Years of Neighbourhood Floristry</h1>
          <p className="text-base text-botanical-charcoal/90 leading-relaxed">
            Founded six years ago by <strong>Meera Nair</strong>, Petal & Stem started as a sunlit corner flower table serving neighbours, morning pooja shoppers, and word-of-mouth weddings.
          </p>
          <p className="text-sm sm:text-base text-botanical-charcoal/85 leading-relaxed">
            Every morning at 5:30 AM, we hand-select crisp stems from local growers — peonies, garden roses, Oriental lilies, marigolds, and sacred pink lotuses — conditioning each stem in cool botanical water before wrapping your bouquet in breathable linen and kraft paper.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href="/shop" className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center">
              Shop Today’s Blooms
            </Link>
            <Link href="/contact" className="min-h-[44px] px-6 rounded-pill bg-white border border-beige-border text-botanical text-sm font-medium inline-flex items-center">
              Visit Our Studio
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-card bg-white border border-beige-border p-6">
          <h2 className="font-serif text-xl text-botanical">Freshness Guarantee</h2>
          <p className="mt-2 text-sm text-botanical-charcoal/80">
            Zero cold-storage leftovers. We cap daily orders so every arrangement receives unhurried florist attention.
          </p>
        </div>
        <div className="rounded-card bg-white border border-beige-border p-6">
          <h2 className="font-serif text-xl text-botanical">Thoughtful Wrapping</h2>
          <p className="mt-2 text-sm text-botanical-charcoal/80">
            Recyclable cotton-kraft wraps, satin ribbons, handwritten cards, and optional price-free gift receipts.
          </p>
        </div>
        <div className="rounded-card bg-white border border-beige-border p-6">
          <h2 className="font-serif text-xl text-botanical">2:00 PM IST Cutoff</h2>
          <p className="mt-2 text-sm text-botanical-charcoal/80">
            Order before 2:00 PM IST for reliable same-day hand delivery across serviceable pincodes or zero-fee shop pickup.
          </p>
        </div>
      </div>
    </div>
  );
}
