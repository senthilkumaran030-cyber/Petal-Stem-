import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const staticRoutes = [
    '',
    '/shop',
    '/wedding-events',
    '/custom-orders',
    '/subscriptions',
    '/about',
    '/gallery',
    '/reviews',
    '/contact',
    '/faq',
    '/track-order',
    '/privacy-policy',
    '/terms',
    '/shipping-policy',
    '/return-refund-policy',
  ];

  const categories = db.listCategories();
  const products = db.listProducts();

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.8,
    })),
    ...categories.map((cat) => ({
      url: `${baseUrl}/category/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    })),
    ...products.map((prod) => ({
      url: `${baseUrl}/products/${prod.slug}`,
      lastModified: new Date(prod.created_at),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
  ];
}
