import "server-only";
import { cache } from "react";
import type { Sql } from "postgres";
import { getSql } from "./db";

export type Category = { id: string; slug: string; name: string; hindiName: string; sort: number };
export type ProductSize = { id: string; label: string; grams: number; pricePaise: number; stock: number; sort: number };
export type Product = {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  shortLine: string;
  description: string;
  ingredients: string;
  allergens: string;
  shelfLife: string;
  storage: string;
  spiceLevel: number;
  packArt: string;
  photoUrl: string | null;
  sizes: ProductSize[];
};
export type ProductFilter = {
  category?: string; // category slug
  spice?: number; // exact spice level 0..3
  minPaise?: number; // some one size is within [minPaise, maxPaise]
  maxPaise?: number;
  search?: string; // matches name, short line and description
};

type Db = Sql;

const toNum = (v: unknown) => Number(v);

export async function listCategories(sql: Db = getSql()): Promise<Category[]> {
  const rows = await sql`select id, slug, name, hindi_name, sort from categories where status = 'visible' order by sort, id`;
  return rows.map((r) => ({ id: String(r.id), slug: r.slug, name: r.name, hindiName: r.hindi_name, sort: r.sort }));
}

// Shared select: only published products in visible categories, with active sizes as JSON, so one query returns everything.
const productSelect = (sql: Db) => sql`
  select p.id, p.slug, c.slug as category_slug, c.name as category_name, p.name, p.short_line, p.description, p.ingredients,
    p.allergens, p.shelf_life, p.storage, p.spice_level, p.pack_art, p.photo_url,
    coalesce((select json_agg(json_build_object('id', s.id::text, 'label', s.label, 'grams', s.grams, 'price', s.price_paise::text, 'stock', s.stock, 'sort', s.sort) order by s.sort, s.id)
      from product_sizes s where s.product_id = p.id and s.active), '[]'::json) as sizes
  from products p join categories c on c.id = p.category_id`;

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const toProduct = (r: Row): Product => ({
  id: String(r.id), slug: r.slug, categorySlug: r.category_slug, categoryName: r.category_name, name: r.name,
  shortLine: r.short_line, description: r.description, ingredients: r.ingredients, allergens: r.allergens,
  shelfLife: r.shelf_life, storage: r.storage, spiceLevel: r.spice_level, packArt: r.pack_art, photoUrl: r.photo_url,
  sizes: (r.sizes as Row[]).map((s) => ({ id: s.id, label: s.label, grams: s.grams, pricePaise: toNum(s.price), stock: s.stock, sort: s.sort })),
});

/** Published products in visible categories. Filters combine with AND. */
export async function listProducts(filter: ProductFilter = {}, sql: Db = getSql()): Promise<Product[]> {
  const search = filter.search?.trim();
  const like = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null;
  const rows = await sql`${productSelect(sql)}
    where p.status = 'published' and c.status = 'visible'
    ${filter.category ? sql`and c.slug = ${filter.category}` : sql``}
    ${filter.spice !== undefined ? sql`and p.spice_level = ${filter.spice}` : sql``}
    ${filter.minPaise !== undefined || filter.maxPaise !== undefined
      ? sql`and exists (select 1 from product_sizes s where s.product_id = p.id and s.active and s.stock > 0
          and s.price_paise >= ${filter.minPaise ?? 0} and s.price_paise <= ${filter.maxPaise ?? Number.MAX_SAFE_INTEGER})`
      : sql``}
    ${like ? sql`and (p.name ilike ${like} or p.short_line ilike ${like} or p.description ilike ${like})` : sql``}
    order by c.sort, p.id`;
  return rows.map(toProduct);
}

export async function getProductBySlug(slug: string, sql: Db = getSql()): Promise<Product | null> {
  const [row] = await sql`${productSelect(sql)} where p.slug = ${slug} and p.status = 'published' and c.status = 'visible'`;
  return row ? toProduct(row) : null;
}

/** Visible categories for the shell (header, footer, menu, 404). A database failure gives no category links instead of breaking every page. */
/** One categories read per request: the layout shell and the home page both need it. */
export const listCategoriesOnce = cache(() => listCategories());

export async function listNavCategories(sql?: Db): Promise<Pick<Category, "name" | "slug" | "hindiName">[]> {
  try {
    return (await (sql ? listCategories(sql) : listCategoriesOnce())).map(({ name, slug, hindiName }) => ({ name, slug, hindiName }));
  } catch {
    return [];
  }
}
