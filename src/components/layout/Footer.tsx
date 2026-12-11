'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import MeadowRiseFooter from '@/components/ui/meadow-rise-footer';

const FOOTER_COLUMNS = [
  {
    title: 'Explore Blooms',
    links: [
      { label: 'Shop All Flowers', href: '/shop' },
      { label: 'Fresh Bouquets', href: '/category/fresh-bouquets' },
      { label: 'Single Stems & Pooja', href: '/category/single-stems' },
      { label: 'Wedding & Event Flowers', href: '/wedding-events' },
      { label: 'Create Your Bouquet', href: '/custom-orders' },
      { label: 'Flower Subscriptions', href: '/subscriptions' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'Track Your Order', href: '/track-order' },
      { label: 'About Meera & Studio', href: '/about' },
      { label: 'Floral Gallery', href: '/gallery' },
      { label: 'Customer Reviews', href: '/reviews' },
      { label: 'FAQ', href: '/faq' },
    ],
  },
  {
    title: 'Visit Studio',
    links: [
      { label: '12th Main, Indiranagar (Placeholder)', href: '/contact' },
      { label: 'Daily 9 AM – 9 PM IST', href: '/contact' },
      { label: '+91 80 0000 0000', href: '/contact' },
      { label: 'hello@petalandstem.example', href: '/contact' },
    ],
  },
];

const FOOTER_SOCIALS = [
  { icon: 'instagram' as const, href: '/contact', label: '@petalandstem.blr on Instagram' },
  { icon: 'facebook' as const, href: '/contact', label: 'Petal & Stem on Facebook' },
  { icon: 'linkedin' as const, href: '/contact', label: 'Petal & Stem on LinkedIn' },
];

const FOOTER_LEGAL = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
  { label: 'Return & Refunds', href: '/return-refund-policy' },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  async function handleNewsletterSubscribe(email: string) {
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to subscribe right now.');
    }
  }

  return (
    <MeadowRiseFooter
      name="Petal & Stem"
      brandHref="/"
      logo={
        <span className="inline-flex items-center rounded-2xl bg-cream px-2.5 py-1 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand/petal-stem-logo-transparent.webp"
            alt="Petal & Stem"
            width={1048}
            height={853}
            className="h-10 w-auto object-contain"
          />
        </span>
      }
      heading={"Fresh blooms for\n*every moment* in bloom."}
      subheading="Hand-tied bouquets from ₹749 · Single stems from ₹349 · Weekly & monthly subscriptions from ₹1,199 · Same-day delivery before 2:00 PM IST."
      cta={{ label: 'Shop Fresh Flowers', href: '/shop' }}
      tagline="Your neighbourhood flower boutique for six years — handcrafted daily by Meera Nair and team."
      newsletter
      placeholder="you@example.com"
      onSubscribe={handleNewsletterSubscribe}
      successMessage="Welcome to Petal & Stem! Watch your inbox for seasonal stems."
      columns={FOOTER_COLUMNS}
      socialTitle="Connect"
      socials={FOOTER_SOCIALS}
      copyright={`© ${new Date().getFullYear()} Petal & Stem Floristry. Handcrafted in India.`}
      poweredBy={{ prefix: 'Powered by', label: 'ShriProCraft', href: 'https://shriprocraft.com/' }}
      legal={FOOTER_LEGAL}
      preset="meadow"
      seed={7}
      height="860px"
      heroHeight="clamp(390px, 50svh, 520px)"
      maxWidth="1280px"
    />
  );
}
