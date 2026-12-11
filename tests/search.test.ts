import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  buildSearchSuggestions,
  highlightMatchSegments,
  scoreProductQuery,
} from '@/lib/search';

describe('Header & Catalogue Live Search', () => {
  const products = db.listProducts();
  const categories = db.listCategories();

  it('matches products from a single typed letter and ranks prefix matches higher', () => {
    const scored = products
      .map((p) => ({ p, score: scoreProductQuery(p, 'r') }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    expect(scored.length).toBeGreaterThan(0);
    // Word-prefix matches on rose / roses should rank near the top
    const topNames = scored.slice(0, 5).map((x) => x.p.name.toLowerCase());
    expect(topNames.some((n) => n.includes('rose'))).toBe(true);
  });

  it('builds relevant flower, occasion, category, and product suggestions as user types', () => {
    const peonySuggestions = buildSearchSuggestions(products, categories, 'p', 6);
    expect(peonySuggestions.length).toBeGreaterThan(0);
    expect(peonySuggestions.some((s) => s.label.toLowerCase().includes('p'))).toBe(true);

    const lotusSuggestions = buildSearchSuggestions(products, categories, 'lot', 6);
    expect(lotusSuggestions.some((s) => s.label.toLowerCase().includes('lotus'))).toBe(true);
  });

  it('returns popular default suggestions when the search query is empty', () => {
    const defaults = buildSearchSuggestions(products, categories, '', 6);
    expect(defaults.length).toBe(6);
    expect(defaults.some((s) => s.kind === 'flower')).toBe(true);
    expect(defaults.some((s) => s.kind === 'occasion')).toBe(true);
  });

  it('highlights typed letters case-insensitively without mutating characters', () => {
    const segments = highlightMatchSegments('Blush Peony Cloud', 'peo');
    expect(segments).toEqual([
      { text: 'Blush ', match: false },
      { text: 'Peo', match: true },
      { text: 'ny Cloud', match: false },
    ]);
  });
});
