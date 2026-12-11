'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { ProductCard } from './ProductCard';

interface ShopCatalogClientProps {
  initialProducts: Product[];
  categories: Category[];
  lockedCategorySlug?: string;
  pageTitle: string;
  pageDescription: string;
}

const OCCASIONS = ['Birthday', 'Anniversary', 'Sympathy', 'Wedding'];

export function ShopCatalogClient({
  initialProducts,
  categories,
  lockedCategorySlug,
  pageTitle,
  pageDescription,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(lockedCategorySlug || searchParams.get('category') || 'all');
  const [occasion, setOccasion] = useState(searchParams.get('occasion') || 'all');
  const [flower, setFlower] = useState(searchParams.get('flower') || 'all');
  const [priceBucket, setPriceBucket] = useState(searchParams.get('price') || 'all');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('availability') === 'in_stock');
  const [seasonalOnly, setSeasonalOnly] = useState(searchParams.get('seasonal') === 'true');
  const [bestsellerOnly, setBestsellerOnly] = useState(searchParams.get('bestseller') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const lastPushedQsRef = useRef<string | null>(searchParams.toString());

  // Sync external URL changes (e.g., submitting header search while already on /shop)
  useEffect(() => {
    const currentQs = searchParams.toString();
    if (currentQs === lastPushedQsRef.current) return;
    lastPushedQsRef.current = currentQs;
    setQ(searchParams.get('q') || '');
    if (!lockedCategorySlug) {
      setCategory(searchParams.get('category') || 'all');
    }
    setOccasion(searchParams.get('occasion') || 'all');
    setFlower(searchParams.get('flower') || 'all');
  }, [searchParams, lockedCategorySlug]);

  const availableOccasions = useMemo(
    () =>
      lockedCategorySlug === 'fresh-bouquets'
        ? OCCASIONS.filter((o) => o !== 'Sympathy')
        : OCCASIONS,
    [lockedCategorySlug]
  );

  const flowerTypes = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => set.add(p.flower_type));
    return Array.from(set).sort();
  }, [initialProducts]);

  // Sync filter state to URL without scrolling
  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (!lockedCategorySlug && category !== 'all') params.set('category', category);
    if (occasion !== 'all') params.set('occasion', occasion);
    if (flower !== 'all') params.set('flower', flower);
    if (priceBucket !== 'all') params.set('price', priceBucket);
    if (inStockOnly) params.set('availability', 'in_stock');
    if (seasonalOnly) params.set('seasonal', 'true');
    if (bestsellerOnly) params.set('bestseller', 'true');
    if (sort !== 'popular') params.set('sort', sort);

    const qs = params.toString();
    lastPushedQsRef.current = qs;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [q, category, occasion, flower, priceBucket, inStockOnly, seasonalOnly, bestsellerOnly, sort, pathname, router, lockedCategorySlug]);

  const filteredProducts = useMemo(() => {
    let list = [...initialProducts];

    if (category !== 'all') {
      list = list.filter((p) => p.category_slug === category);
    }
    if (occasion !== 'all') {
      list = list.filter((p) => p.occasions.some((o) => o.toLowerCase() === occasion.toLowerCase()));
    }
    if (flower !== 'all') {
      list = list.filter((p) => p.flower_type.toLowerCase() === flower.toLowerCase());
    }
    if (inStockOnly) {
      list = list.filter((p) => p.is_available && p.stock_count > 0);
    }
    if (seasonalOnly) {
      list = list.filter((p) => p.is_seasonal);
    }
    if (bestsellerOnly) {
      list = list.filter((p) => p.is_bestseller);
    }

    if (priceBucket !== 'all') {
      list = list.filter((p) => {
        const minP = Math.min(...p.variants.map((v) => v.price_inr));
        if (priceBucket === 'under-1000') return minP < 1000;
        if (priceBucket === '1000-2500') return minP >= 1000 && minP <= 2500;
        if (priceBucket === '2500-plus') return minP > 2500;
        return true;
      });
    }

    const query = q.trim().toLowerCase();
    if (query) {
      list = list
        .map((p) => {
          let score = 0;
          const name = p.name.toLowerCase();
          const fl = p.flower_type.toLowerCase();
          const cat = (p.category_name || '').toLowerCase();
          const occ = p.occasions.join(' ').toLowerCase();
          if (name.includes(query)) score += 45;
          if (fl.includes(query)) score += 30;
          if (occ.includes(query)) score += 25;
          if (cat.includes(query)) score += 20;
          if (p.description.toLowerCase().includes(query)) score += 10;
          return { p, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.p);
    } else {
      list.sort((a, b) => {
        const aMin = Math.min(...a.variants.map((v) => v.price_inr));
        const bMin = Math.min(...b.variants.map((v) => v.price_inr));
        if (sort === 'price_asc') return aMin - bMin;
        if (sort === 'price_desc') return bMin - aMin;
        if (sort === 'newest') return b.created_at.localeCompare(a.created_at);
        return b.popularity_score - a.popularity_score;
      });
    }

    return list;
  }, [initialProducts, category, occasion, flower, inStockOnly, seasonalOnly, bestsellerOnly, priceBucket, q, sort]);

  function resetFilters() {
    setQ('');
    if (!lockedCategorySlug) setCategory('all');
    setOccasion('all');
    setFlower('all');
    setPriceBucket('all');
    setInStockOnly(false);
    setSeasonalOnly(false);
    setBestsellerOnly(false);
    setSort('popular');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Page Header */}
      <div className="mb-8 border-b border-beige-border pb-6">
        <h1 className="font-serif text-display-lg text-botanical">{pageTitle}</h1>
        <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85 max-w-2xl">{pageDescription}</p>
      </div>

      {/* Top Search & Sort Bar */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between mb-6">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-botanical/65 absolute left-4 top-1/2 -translate-y-1/2" />
          <label htmlFor="catalog-search" className="sr-only">
            Search flowers
          </label>
          <input
            id="catalog-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search bouquet, flower type, or occasion..."
            className="w-full min-h-[44px] pl-11 pr-4 rounded-pill border border-beige-border bg-white text-sm text-botanical-charcoal"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden min-h-[44px] px-4 rounded-pill bg-white border border-beige-border text-sm font-medium text-botanical inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <label htmlFor="catalog-sort" className="text-xs font-medium text-botanical-charcoal/75 hidden sm:inline">
            Sort by:
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="min-h-[44px] rounded-pill border border-beige-border bg-white px-4 text-sm text-botanical-charcoal"
          >
            <option value="popular">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 rounded-card bg-white border border-beige-border p-5 space-y-6 shadow-soft ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
          aria-label="Product filters"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-botanical flex items-center gap-2">
              <Filter className="w-4 h-4" /> Refine Blooms
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-botanical underline underline-offset-2"
            >
              Reset
            </button>
          </div>

          {!lockedCategorySlug && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-botanical/75 mb-2">Category</h3>
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-botanical/75 mb-2">Occasion</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOccasion('all')}
                className={`px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors ${
                  occasion === 'all'
                    ? 'bg-botanical text-white border-botanical'
                    : 'bg-cream text-botanical-charcoal border-beige-border hover:bg-blush/40'
                }`}
              >
                All
              </button>
              {availableOccasions.map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setOccasion(occ)}
                  className={`px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors ${
                    occasion.toLowerCase() === occ.toLowerCase()
                      ? 'bg-botanical text-white border-botanical'
                      : 'bg-cream text-botanical-charcoal border-beige-border hover:bg-blush/40'
                  }`}
                >
                  {occ}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-botanical/75 mb-2">Flower Type</h3>
            <select
              aria-label="Filter by flower type"
              value={flower}
              onChange={(e) => setFlower(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
            >
              <option value="all">All Flower Types</option>
              {flowerTypes.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-botanical/75 mb-2">Price Range</h3>
            <select
              aria-label="Filter by price range"
              value={priceBucket}
              onChange={(e) => setPriceBucket(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
            >
              <option value="all">Any Price</option>
              <option value="under-1000">Under ₹1,000</option>
              <option value="1000-2500">₹1,000 – ₹2,500</option>
              <option value="2500-plus">Above ₹2,500</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-beige-border">
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#355B43]"
              />
              In Stock Only
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={bestsellerOnly}
                onChange={(e) => setBestsellerOnly(e.target.checked)}
                className="w-4 h-4 accent-[#355B43]"
              />
              Bestsellers
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={seasonalOnly}
                onChange={(e) => setSeasonalOnly(e.target.checked)}
                className="w-4 h-4 accent-[#355B43]"
              />
              Seasonal Arrivals
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs sm:text-sm text-botanical-charcoal/75">
            <span>
              Showing <strong className="text-botanical">{filteredProducts.length}</strong> arrangements
            </span>
            {(q || occasion !== 'all' || flower !== 'all' || priceBucket !== 'all' || inStockOnly || seasonalOnly || bestsellerOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-botanical hover:underline"
              >
                <X className="w-3.5 h-3.5" /> Clear active filters
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-card bg-white border border-beige-border p-12 text-center">
              <p className="font-serif text-xl text-botanical">No blooms matched those filters</p>
              <p className="mt-2 text-sm text-botanical-charcoal/80">
                Try clearing a filter or ask Meera to craft a bespoke arrangement for your occasion.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium"
              >
                Show All Flowers
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
