import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { ProductDetailClient } from '@/components/shop/ProductDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = db.getProductBySlug(slug);
  if (!product) return { title: 'Product Not Found' };
  const minPrice = Math.min(...product.variants.map((v) => v.price_inr));
  return {
    title: `${product.name} — ₹${minPrice.toLocaleString('en-IN')}`,
    description: product.description,
    openGraph: {
      title: `${product.name} | Petal & Stem`,
      description: product.description,
      images: product.images[0]?.slug
        ? [{ url: `/images/catalog/${product.images[0].slug}-1200.webp` }]
        : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = db.getProductBySlug(slug);
  if (!product) notFound();

  const all = db.listProducts();
  const related = all
    .filter((p) => p.id !== product.id && (p.category_id === product.category_id || p.is_bestseller))
    .slice(0, 4);
  const reviews = db.listReviews(product.id);
  const minPrice = Math.min(...product.variants.map((v) => v.price_inr));

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    category: product.category_name,
    image: product.images[0]?.slug
      ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/images/catalog/${product.images[0].slug}-1200.webp`
      : undefined,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: minPrice,
      highPrice: Math.max(...product.variants.map((v) => v.price_inr)),
      availability: product.is_available && product.stock_count > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailClient product={product} relatedProducts={related} initialReviews={reviews} />
    </>
  );
}
