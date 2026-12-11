import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { ShopCatalogClient } from '@/components/shop/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = db.listCategories().find((c) => c.slug === slug);
  if (!cat) return { title: 'Category Not Found' };
  return {
    title: `${cat.name} | Shop Fresh Florals`,
    description: cat.description,
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = db.listCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const products = db.listProducts();

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-botanical">Loading category...</div>}>
      <ShopCatalogClient
        initialProducts={products}
        categories={categories}
        lockedCategorySlug={category.slug}
        pageTitle={category.name}
        pageDescription={category.description}
      />
    </Suspense>
  );
}
