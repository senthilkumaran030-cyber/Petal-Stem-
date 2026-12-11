import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';

export const metadata: Metadata = {
  title: 'Floral Gallery | Wedding Arches, Mandaps & Event Styling',
  description:
    'Explore Petal & Stem’s curated wedding and event floral installations, coastal ceremony arches, and reception decor.',
};

const GALLERY_ITEMS = [
  {
    slug: 'twilight-beach-wedding-arch',
    title: 'Twilight Beach Wedding Arch',
    category: 'Coastal Weddings',
    alt: 'Evening beach wedding ceremony arch with blue and white florals and candle lanterns',
  },
  {
    slug: 'crimson-rose-velvet-hoop-arch',
    title: 'Crimson Rose & Velvet Hoop',
    category: 'Engagement & Reception',
    alt: 'Gold hoop floral backdrop with crimson roses, red velvet drape, and cream bench',
  },
  {
    slug: 'pastel-butterfly-aisle-decor',
    title: 'Pastel Butterfly Aisle & Ceiling',
    category: 'Fairytale Decor',
    alt: 'Fairytale wedding aisle lined with pastel roses and hydrangeas under illuminated butterfly canopy',
  },
  {
    slug: 'illuminated-wing-ocean-arch',
    title: 'Illuminated Wing Ocean Arch',
    category: 'Evening Ceremony',
    alt: 'Oceanfront evening wedding aisle with candlelit seating and glowing wing floral arch',
  },
  {
    slug: 'chandelier-crescent-rose-arch',
    title: 'Chandelier Crescent Rose Arch',
    category: 'Indoor Stage',
    alt: 'Indoor draped wedding backdrop with blush and ivory rose crescent arch below crystal chandelier',
  },
  {
    slug: 'daytime-beach-canopy-florals',
    title: 'Daytime Beach Canopy Florals',
    category: 'Destination Events',
    alt: 'Sunny tropical white-sand beach wedding canopy accented with bright floral arrangements',
  },
];

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-beige-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Studio Portfolio</p>
          <h1 className="mt-1 font-serif text-display-lg text-botanical">Floral Gallery</h1>
          <p className="mt-2 text-sm text-botanical-charcoal/80 max-w-2xl">
            Curated wedding arches, ceremony aisles, and event floral showcases. Visit{' '}
            <Link href="/wedding-events" className="text-botanical underline underline-offset-4">
              Wedding &amp; Events
            </Link>{' '}
            for packages and consultations.
          </p>
        </div>
        <Link
          href="/custom-orders"
          className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center shrink-0"
        >
          Request Similar Styling
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {GALLERY_ITEMS.map((item) => (
          <figure
            key={item.slug}
            className="group rounded-card bg-white border border-beige-border overflow-hidden shadow-soft flex flex-col justify-between"
          >
            <div className="aspect-[3/4] overflow-hidden bg-beige-soft">
              <ResponsiveFlowerImage
                imageSlug={item.slug}
                imageDir="events"
                alt={item.alt}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <figcaption className="p-4 flex items-center justify-between gap-2">
              <span className="font-serif text-base text-botanical font-medium">{item.title}</span>
              <span className="text-xs px-2.5 py-0.5 rounded-pill bg-blush/70 text-botanical font-medium shrink-0">
                {item.category}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
