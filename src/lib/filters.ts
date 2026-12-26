import type { ProductFilter } from "@/server/catalog";

export type RawParams = Record<string, string | string[] | undefined>;

/** Everything a shop, category or search page reads from the URL, already validated and clamped. */
export type ShopQuery = {
  category?: string; // category slug
  spice?: number; // 0..3
  min?: number; // whole rupees
  max?: number; // whole rupees
  q: string;
};

export const MAX_QUERY_LENGTH = 80;
const MAX_RUPEES = 1_000_000;
const SLUG = /^[a-z0-9-]{1,60}$/;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function wholeNumber(v: string | undefined, max: number): number | undefined {
  const s = v?.trim();
  if (!s || !/^\d{1,9}$/.test(s)) return undefined;
  return Math.min(Number(s), max);
}

/** Reads ?category=&spice=&min=&max=&q= and drops anything invalid. Never throws. */
export function parseShopQuery(raw: RawParams): ShopQuery {
  const cat = first(raw.category)?.trim().toLowerCase();
  const spice = wholeNumber(first(raw.spice), 3);
  let min = wholeNumber(first(raw.min), MAX_RUPEES);
  let max = wholeNumber(first(raw.max), MAX_RUPEES);
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  const q = (first(raw.q) ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH).trim();
  return {
    ...(cat && SLUG.test(cat) ? { category: cat } : {}),
    ...(spice !== undefined ? { spice } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    q,
  };
}

export function toProductFilter(query: ShopQuery): ProductFilter {
  return {
    ...(query.category ? { category: query.category } : {}),
    ...(query.spice !== undefined ? { spice: query.spice } : {}),
    ...(query.min !== undefined ? { minPaise: query.min * 100 } : {}),
    ...(query.max !== undefined ? { maxPaise: query.max * 100 } : {}),
    ...(query.q ? { search: query.q } : {}),
  };
}

/** How many filters are on, for the "Filters (2)" button. Search text is not a filter. */
export function activeFilterCount(query: ShopQuery, includeCategory: boolean): number {
  return [includeCategory && query.category, query.spice !== undefined, query.min !== undefined, query.max !== undefined].filter(Boolean).length;
}

export const SPICE_LABELS = ["No heat", "Mild", "Medium hot", "Very hot"] as const;
