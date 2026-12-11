import type { Metadata } from 'next';
import Script from 'next/script';
import { Cormorant_Garamond, DM_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';
import { db } from '@/lib/db';
import { StoreProvider } from '@/components/providers/StoreProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'Petal & Stem | Boutique Fresh Flower Delivery & Floral Studio',
    template: '%s | Petal & Stem',
  },
  description:
    'Thoughtfully arranged fresh flower bouquets, single stems, wedding florals, and weekly subscriptions crafted by Meera Nair. Same-day delivery on orders before 2:00 PM IST.',
  keywords: [
    'flower shop near me',
    'fresh flower delivery',
    'wedding flowers',
    'same day bouquet delivery',
    'Petal and Stem',
    'Bengaluru florist',
  ],
  openGraph: {
    type: 'website',
    siteName: 'Petal & Stem',
    title: 'Petal & Stem | Flowers That Make Every Moment Bloom',
    description:
      'Boutique hand-tied bouquets, wedding decor, and floral subscriptions with 2:00 PM IST same-day delivery.',
    images: [{ url: '/images/catalog/blush-pink-peony-bouquet-01-1200.webp', width: 1200, height: 800 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Petal & Stem | Fresh Flower Boutique',
    description: 'Handcrafted seasonal bouquets & wedding florals.',
  },
};

export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = db.getSiteSettings();
  const ga4Id = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;

  const localBusinessJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Florist',
    name: 'Petal & Stem',
    founder: 'Meera Nair',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    telephone: process.env.NEXT_PUBLIC_SHOP_PHONE || '+91 80 0000 0000',
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '12th Main Road, Indiranagar',
      addressLocality: 'Bengaluru',
      addressRegion: 'KA',
      postalCode: '560038',
      addressCountry: 'IN',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '09:00',
        closes: '21:00',
      },
    ],
  };

  return (
    <html lang="en" className={`${playfair.variable} ${cormorant.variable} ${dmSans.variable}`}>
      <body className="min-h-screen flex flex-col bg-cream text-botanical-charcoal">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />

        {ga4Id && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${ga4Id}');`}
            </Script>
          </>
        )}

        <StoreProvider>
          <Navbar promoBanner={settings.promo_banner} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
