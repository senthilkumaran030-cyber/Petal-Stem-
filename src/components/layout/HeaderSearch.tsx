'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Flower2, Search, Sparkles, Tag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Product } from '@/lib/types';
import { highlightMatchSegments, type SearchSuggestion } from '@/lib/search';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';

interface HeaderSearchProps {
  variant?: 'inline' | 'mobile';
  autoFocus?: boolean;
  onClose?: () => void;
}

interface SearchApiResponse {
  products: Product[];
  total: number;
  suggestions?: SearchSuggestion[];
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = highlightMatchSegments(text, query);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.match ? (
          <mark key={idx} className="bg-blush text-botanical font-semibold rounded px-0.5">
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

function SuggestionIcon({ kind }: { kind: SearchSuggestion['kind'] }) {
  if (kind === 'flower') return <Flower2 className="w-3.5 h-3.5 text-botanical shrink-0" />;
  if (kind === 'occasion') return <Sparkles className="w-3.5 h-3.5 text-rose-deep shrink-0" />;
  if (kind === 'category') return <Tag className="w-3.5 h-3.5 text-botanical shrink-0" />;
  return <Search className="w-3.5 h-3.5 text-botanical/70 shrink-0" />;
}

export function HeaderSearch({
  variant = 'inline',
  autoFocus = false,
  onClose,
}: HeaderSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, [pathname]);

  // Auto-focus when opened in mobile drawer/row
  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
      setOpen(true);
    }
  }, [autoFocus]);

  // Dismiss dropdown when clicking outside
  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  // Listen to every typed letter (1+ chars) or fetch popular suggestions on focus
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    const controller = new AbortController();
    const delayMs = trimmed.length === 0 ? 0 : 100;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url = trimmed
          ? `/api/products?q=${encodeURIComponent(trimmed)}&limit=6`
          : '/api/products?limit=4&sort=popular';
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as SearchApiResponse;
          setResults(data.products);
          setTotalMatches(data.total);
          setSuggestions(data.suggestions || []);
        }
      } catch {
        // Ignore aborted requests from rapid typing
      } finally {
        setLoading(false);
      }
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  function closeSearch() {
    setOpen(false);
    setActiveIndex(-1);
    onClose?.();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeIndex >= 0 && results[activeIndex]) {
      const target = results[activeIndex];
      closeSearch();
      router.push(`/products/${target.slug}`);
      return;
    }
    const q = query.trim();
    closeSearch();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      if (variant === 'mobile') onClose?.();
      return;
    }
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      }
    }
  }

  const trimmedQuery = query.trim();
  const isInline = variant === 'inline';

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search flowers, bouquets, and occasions"
        className="flex items-center gap-2"
      >
        <div className="relative flex-1 flex items-center">
          <Search
            className="w-4 h-4 text-botanical/70 pointer-events-none absolute left-3.5"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            role="combobox"
            aria-label="Search blooms, flowers, or occasions"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
            }
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isInline
                ? 'Search roses, peonies, lotus...'
                : 'Search flowers, bouquets, occasions...'
            }
            className={`w-full rounded-pill border border-beige-border bg-cream/85 text-sm text-botanical-charcoal placeholder:text-botanical-charcoal/55 pl-9 pr-8 transition-all focus:bg-white focus:border-botanical focus:outline-none focus:ring-2 focus:ring-botanical/15 ${
              isInline ? 'h-10' : 'min-h-[44px]'
            }`}
          />
          {query.length > 0 && (
            <button
              type="button"
              aria-label="Clear search query"
              onClick={() => {
                setQuery('');
                setActiveIndex(-1);
                setOpen(true);
                inputRef.current?.focus();
              }}
              className="absolute right-2.5 p-1 rounded-full text-botanical-charcoal/60 hover:text-botanical hover:bg-beige-soft transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!isInline && onClose && (
          <button
            type="button"
            aria-label="Close search bar"
            onClick={closeSearch}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-botanical hover:bg-beige-soft shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            id={listboxId}
            role="listbox"
            aria-label="Live product search results and suggestions"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className={`z-50 mt-2 rounded-card border border-beige-border bg-white shadow-lift overflow-hidden ${
              isInline
                ? 'absolute right-0 top-full w-[min(92vw,31rem)]'
                : 'w-full'
            }`}
          >
            <div className="max-h-[72vh] overflow-y-auto divide-y divide-beige-border/60">
              {/* Relevant Suggestions */}
              {suggestions.length > 0 && (
                <div className="p-3.5 bg-cream/65">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-botanical/75">
                      {trimmedQuery ? 'Suggested Searches' : 'Popular Searches'}
                    </p>
                    {loading && (
                      <span className="text-[11px] text-botanical-charcoal/60">
                        Updating…
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((s) => (
                      <Link
                        key={`${s.kind}-${s.label}`}
                        href={s.href}
                        onClick={() => closeSearch()}
                        className="inline-flex items-center gap-1.5 rounded-pill border border-beige-border bg-white px-3 py-1.5 text-xs font-medium text-botanical hover:bg-blush/50 hover:border-rose-soft transition-colors"
                      >
                        <SuggestionIcon kind={s.kind} />
                        <span>
                          <HighlightedText text={s.label} query={trimmedQuery} />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching Products */}
              <div className="p-2.5">
                <div className="px-2 py-1 flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-botanical/75">
                    {trimmedQuery
                      ? `Matching Blooms${totalMatches > 0 ? ` (${totalMatches})` : ''}`
                      : 'Trending Arrangements'}
                  </p>
                </div>

                {results.length === 0 ? (
                  <div className="px-3 py-4 text-xs text-botanical-charcoal/75">
                    {loading ? (
                      'Searching fresh stems…'
                    ) : (
                      <>
                        No exact matches for &ldquo;{trimmedQuery}&rdquo;. Try another stem or{' '}
                        <Link
                          href="/custom-orders"
                          onClick={() => closeSearch()}
                          className="text-botanical font-medium underline underline-offset-2"
                        >
                          request a Custom Bouquet
                        </Link>
                        .
                      </>
                    )}
                  </div>
                ) : (
                  <ul className={`space-y-1 transition-opacity ${loading ? 'opacity-75' : 'opacity-100'}`}>
                    {results.map((item, idx) => {
                      const minPrice = Math.min(...item.variants.map((v) => v.price_inr));
                      const firstImg = item.images?.[0];
                      const inStock = item.is_available && item.stock_count > 0;
                      const isActive = idx === activeIndex;

                      return (
                        <li
                          key={item.id}
                          id={`${listboxId}-option-${idx}`}
                          role="option"
                          aria-selected={isActive}
                        >
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => closeSearch()}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                              isActive ? 'bg-blush/50' : 'hover:bg-cream'
                            }`}
                          >
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-beige-border shrink-0 bg-beige-soft">
                              <ResponsiveFlowerImage
                                imageSlug={item.has_placeholder_image ? undefined : firstImg?.slug}
                                imageUrl={item.has_placeholder_image ? undefined : firstImg?.url}
                                hasPlaceholder={item.has_placeholder_image || !firstImg}
                                placeholderLabel={item.name}
                                alt={firstImg?.alt || item.name}
                                width={96}
                                height={96}
                                sizes="48px"
                                className="h-full w-full"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-botanical truncate">
                                <HighlightedText text={item.name} query={trimmedQuery} />
                              </p>
                              <p className="text-xs text-botanical-charcoal/70 truncate">
                                {item.category_name} ·{' '}
                                <HighlightedText text={item.flower_type} query={trimmedQuery} />
                              </p>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-sm font-semibold text-botanical">
                                ₹{minPrice.toLocaleString('en-IN')}
                              </p>
                              <span
                                className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-pill ${
                                  inStock
                                    ? 'bg-sage/20 text-botanical'
                                    : 'bg-beige-soft text-botanical-charcoal/70'
                                }`}
                              >
                                {inStock ? 'In Stock' : 'Sold Out'}
                              </span>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* View all link */}
              {trimmedQuery && results.length > 0 && (
                <div className="p-2.5 bg-cream/60">
                  <Link
                    href={`/shop?q=${encodeURIComponent(trimmedQuery)}`}
                    onClick={() => closeSearch()}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-botanical hover:bg-blush/50 transition-colors"
                  >
                    <span>
                      See all {totalMatches} result{totalMatches === 1 ? '' : 's'} for &ldquo;{trimmedQuery}&rdquo;
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
