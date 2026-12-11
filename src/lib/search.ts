import type { Category, Product } from './types';

export type SearchSuggestionKind = 'flower' | 'category' | 'occasion' | 'term';

export interface SearchSuggestion {
  label: string;
  kind: SearchSuggestionKind;
  href: string;
  query: string;
}

const POPULAR_TERMS: SearchSuggestion[] = [
  { label: 'Peony', kind: 'flower', href: '/shop?q=Peony', query: 'Peony' },
  { label: 'Red Roses', kind: 'term', href: '/shop?q=Red%20Roses', query: 'Red Roses' },
  { label: 'Lotus', kind: 'flower', href: '/shop?q=Lotus', query: 'Lotus' },
  { label: 'Orchid', kind: 'flower', href: '/shop?q=Orchid', query: 'Orchid' },
  { label: 'Birthday', kind: 'occasion', href: '/shop?occasion=Birthday', query: 'Birthday' },
  { label: 'Anniversary', kind: 'occasion', href: '/shop?occasion=Anniversary', query: 'Anniversary' },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordPrefix(text: string, q: string): boolean {
  if (!text || !q) return false;
  const re = new RegExp(`(?:^|[\\s&/-])${escapeRegex(q)}`, 'i');
  return re.test(text);
}

/**
 * Computes relevance score for a product against a typed search query.
 * Gives priority to exact and word-prefix matches so typing even 1-2 letters
 * surfaces the most intuitive blooms first.
 */
export function scoreProductQuery(product: Product, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  let score = 0;
  const name = product.name.toLowerCase();
  const flower = product.flower_type.toLowerCase();
  const category = (product.category_name || '').toLowerCase();
  const occasions = product.occasions.join(' ').toLowerCase();
  const description = product.description.toLowerCase();

  if (name === q) score += 120;
  else if (name.startsWith(q)) score += 85;
  else if (hasWordPrefix(name, q)) score += 60;
  else if (name.includes(q)) score += 40;

  if (flower === q) score += 65;
  else if (flower.startsWith(q)) score += 45;
  else if (hasWordPrefix(flower, q)) score += 35;
  else if (flower.includes(q)) score += 22;

  if (product.occasions.some((occ) => occ.toLowerCase().startsWith(q))) score += 32;
  else if (occasions.includes(q)) score += 20;

  if (category.startsWith(q)) score += 28;
  else if (hasWordPrefix(category, q)) score += 22;
  else if (category.includes(q)) score += 14;

  if (description.includes(q)) score += 8;

  return score;
}

/**
 * Generates relevant keyword, flower, occasion, and category suggestions for
 * live search dropdowns. Returns popular defaults when the query is empty.
 */
export function buildSearchSuggestions(
  products: Product[],
  categories: Category[],
  rawQuery: string,
  limit = 6
): SearchSuggestion[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return POPULAR_TERMS.slice(0, limit);
  }

  const candidates: Array<{ suggestion: SearchSuggestion; rank: number }> = [];
  const seen = new Set<string>();

  const pushCandidate = (suggestion: SearchSuggestion, rank: number) => {
    const key = suggestion.label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ suggestion, rank });
  };

  // 1. Matching flower types from active catalogue
  const flowerTypes = Array.from(new Set(products.map((p) => p.flower_type).filter(Boolean)));
  for (const flower of flowerTypes) {
    const lower = flower.toLowerCase();
    if (!lower.includes(q)) continue;
    const rank = lower.startsWith(q) ? 110 : hasWordPrefix(lower, q) ? 90 : 65;
    pushCandidate(
      {
        label: flower,
        kind: 'flower',
        href: `/shop?flower=${encodeURIComponent(flower)}`,
        query: flower,
      },
      rank
    );
  }

  // 2. Matching occasions
  const occasions = Array.from(new Set(products.flatMap((p) => p.occasions).filter(Boolean)));
  for (const occ of occasions) {
    const lower = occ.toLowerCase();
    if (!lower.includes(q)) continue;
    const rank = lower.startsWith(q) ? 105 : hasWordPrefix(lower, q) ? 85 : 60;
    pushCandidate(
      {
        label: occ,
        kind: 'occasion',
        href: `/shop?occasion=${encodeURIComponent(occ)}`,
        query: occ,
      },
      rank
    );
  }

  // 3. Matching categories
  for (const cat of categories) {
    const lower = cat.name.toLowerCase();
    if (!lower.includes(q)) continue;
    const rank = lower.startsWith(q) ? 100 : hasWordPrefix(lower, q) ? 80 : 55;
    pushCandidate(
      {
        label: cat.name,
        kind: 'category',
        href: `/category/${cat.slug}`,
        query: cat.name,
      },
      rank
    );
  }

  // 4. Matching product titles as search term suggestions
  const scoredProducts = products
    .map((p) => ({ p, score: scoreProductQuery(p, q) }))
    .filter((entry) => entry.score >= 40)
    .sort((a, b) => b.score - a.score || b.p.popularity_score - a.p.popularity_score);

  for (const { p, score } of scoredProducts) {
    pushCandidate(
      {
        label: p.name,
        kind: 'term',
        href: `/products/${p.slug}`,
        query: p.name,
      },
      score - 5
    );
  }

  return candidates
    .sort((a, b) => b.rank - a.rank || a.suggestion.label.localeCompare(b.suggestion.label))
    .slice(0, limit)
    .map((c) => c.suggestion);
}

/**
 * Splits a display string into matched and unmatched segments so typed letters
 * can be highlighted safely in React without HTML injection.
 */
export function highlightMatchSegments(
  text: string,
  rawQuery: string
): Array<{ text: string; match: boolean }> {
  const q = rawQuery.trim();
  if (!q) return [{ text, match: false }];

  const regex = new RegExp(`(${escapeRegex(q)})`, 'ig');
  const parts = text.split(regex);
  if (parts.length <= 1) return [{ text, match: false }];

  const lowerQ = q.toLowerCase();
  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      match: part.toLowerCase() === lowerQ,
    }));
}
