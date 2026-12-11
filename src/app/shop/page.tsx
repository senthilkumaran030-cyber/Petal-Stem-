import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { ShopCatalogClient } from '@/components/shop/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop Fresh Flowers, Bouquets & Botanical Gifts',
  description:
    'Browse hand-tied fresh bouquets, single stems, wedding garlands, potted plants, chocolates, greeting cards, and ceramic vases for same-day delivery before 2 PM IST.',
};

export default function ShopPage() {
  const products = db.listProducts();
  const categories = db.listCategories();

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-botanical">Loading catalogue...</div>}>
      <ShopCatalogClient
        initialProducts={products}
        categories={categories}
        pageTitle="Shop Fresh Flowers & Botanicals"
        pageDescription="Every bouquet is tied fresh to order using morning market stems. Select your preferred size, add a handwritten gift note, and schedule your delivery window."
      />
    </Suspense>
  );
}
