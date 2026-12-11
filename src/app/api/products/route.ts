import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buildSearchSuggestions, scoreProductQuery } from '@/lib/search';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().toLowerCase();
  const category = (sp.get('category') || '').trim().toLowerCase();
  const occasion = (sp.get('occasion') || '').trim().toLowerCase();
  const flower = (sp.get('flower') || '').trim().toLowerCase();
  const availability = sp.get('availability'); // 'in_stock' | 'all'
  const seasonal = sp.get('seasonal');
  const bestseller = sp.get('bestseller');
  const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) : null;
  const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) : null;
  const sort = sp.get('sort') || 'popular'; // 'popular' | 'price_asc' | 'price_desc' | 'newest'
  const limitParam = sp.get('limit') ? Number(sp.get('limit')) : null;

  const allProducts = db.listProducts();
  const categories = db.listCategories();
  let products = allProducts;

  if (category && category !== 'all') {
    products = products.filter((p) => p.category_slug?.toLowerCase() === category);
  }
  if (occasion && occasion !== 'all') {
    products = products.filter((p) => p.occasions.some((o) => o.toLowerCase() === occasion));
  }
  if (flower && flower !== 'all') {
    products = products.filter((p) => p.flower_type.toLowerCase() === flower);
  }
  if (availability === 'in_stock') {
    products = products.filter((p) => p.is_available && p.stock_count > 0);
  }
  if (seasonal === 'true') {
    products = products.filter((p) => p.is_seasonal);
  }
  if (bestseller === 'true') {
    products = products.filter((p) => p.is_bestseller);
  }

  if (minPrice !== null && !Number.isNaN(minPrice)) {
    products = products.filter((p) => Math.min(...p.variants.map((v) => v.price_inr)) >= minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    products = products.filter((p) => Math.min(...p.variants.map((v) => v.price_inr)) <= maxPrice);
  }

  if (q) {
    const scored = products
      .map((p) => ({ product: p, score: scoreProductQuery(p, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.product.popularity_score - a.product.popularity_score);

    products = scored.map((s) => s.product);
  } else {
    products = [...products].sort((a, b) => {
      const aMin = Math.min(...a.variants.map((v) => v.price_inr));
      const bMin = Math.min(...b.variants.map((v) => v.price_inr));
      if (sort === 'price_asc') return aMin - bMin;
      if (sort === 'price_desc') return bMin - aMin;
      if (sort === 'newest') return b.created_at.localeCompare(a.created_at);
      return b.popularity_score - a.popularity_score;
    });
  }

  const total = products.length;
  const limitedProducts =
    limitParam !== null && Number.isFinite(limitParam) && limitParam > 0
      ? products.slice(0, Math.floor(limitParam))
      : products;
  const suggestions = buildSearchSuggestions(allProducts, categories, q, 6);

  return NextResponse.json({
    products: limitedProducts,
    categories,
    total,
    suggestions,
  });
}
