import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarHeart, Check } from 'lucide-react';
import { db } from '@/lib/db';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';
import { ProductCard } from '@/components/shop/ProductCard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Wedding & Event Flowers | Mandaps, Varmalas & Venue Styling',
  description:
    'Bespoke Indian wedding flowers, courtyard mandaps, bridal bouquets, marigold haldi drapes, and corporate event floristry by Petal & Stem.',
};

const PACKAGE_IMAGE_OVERRIDES: Record<string, { slug: string; dir: 'events'; alt: string }> = {
  'saffron-genda-champa-toran-set': {
    slug: 'grand-crimson-petal-aisle-arch',
    dir: 'events',
    alt: 'Grand crimson and blush rose wedding aisle arch with petal-lined walkway',
  },
  'bridal-ivory-rosewater-bouquet': {
    slug: 'garden-blush-rose-curtain-arch',
    dir: 'events',
    alt: 'Garden blush and ivory rose circular arch with hanging white florals',
  },
  'pastel-hibiscus-table-garland': {
    slug: 'rustic-banquet-floral-tablescape',
    dir: 'events',
    alt: 'Sunlit rustic banquet tablescape styled with fresh floral vases and woven pendants',
  },
  'corporate-reception-orchid-stand': {
    slug: 'better-together-floral-backdrop',
    dir: 'events',
    alt: 'Warm ivory floral ceiling cloud over pleated reception drapery',
  },
};

export default function WeddingEventsPage() {
  const products = db
    .listProducts()
    .filter((p) => p.category_slug === 'wedding-flowers' || p.category_slug === 'event-flowers');

  return (
    <div className="bg-cream">
      <section className="bg-blush-50/70 border-b border-beige-border py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-pill bg-white border border-rose-soft text-xs font-semibold text-botanical">
              <CalendarHeart className="w-3.5 h-3.5 text-rose-deep" /> Wedding &amp; Event Studio
            </span>
            <h1 className="font-serif text-hero text-botanical">
              Florals Crafted for Unforgettable Gatherings
            </h1>
            <p className="text-base text-botanical-charcoal/90 leading-relaxed">
              From intimate courtyard muhurthams and fragrant jasmine varmalas to warm candlelit receptions and boutique brand launches, we style fresh, non-plastic floral environments.
            </p>
            <ul className="space-y-2 text-sm text-botanical-charcoal/85">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-botanical" /> Dedicated site walkthrough &amp; colour board</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-botanical" /> Fresh morning market sourcing (roses, marigolds, lotuses, peonies)</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-botanical" /> Transparent packages starting from ₹18,500</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/custom-orders?tab=Wedding%20Decoration"
                className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover"
              >
                Book Wedding Consultation
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/gallery"
                className="min-h-[48px] px-7 rounded-pill bg-white border border-beige-border text-botanical text-sm font-medium inline-flex items-center"
              >
                View Event Gallery
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[2rem] overflow-hidden border border-beige-border bg-white p-3 shadow-lift">
              <div className="aspect-[3/4] max-h-[540px] w-full rounded-[1.5rem] overflow-hidden">
                <ResponsiveFlowerImage
                  imageSlug="sunlit-blush-orchid-wedding-arch"
                  imageDir="events"
                  alt="Sunlit blush rose and white orchid wedding arch with petal aisle and pillar candles"
                  priority
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-serif text-display-md text-botanical mb-8">Wedding &amp; Event Packages</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              imageOverride={PACKAGE_IMAGE_OVERRIDES[p.slug]}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
