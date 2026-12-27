import "server-only";
import type { Sql, TransactionSql } from "postgres";
import { getSql } from "../db";

export const PRODUCT_STATUSES = ["draft", "published", "hidden", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export type SizeInput = { id?: string; label: string; grams: number; pricePaise: number; stock: number; active: boolean };
export type ProductInput = {
  name: string; categoryId: string; shortLine: string; description: string; ingredients: string; allergens: string;
  shelfLife: string; storage: string; spiceLevel: number; sizes: SizeInput[];
};
export type Errors = Partial<Record<string, string>>;

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const MAX_SIZES = 12;

/** Rupees typed by a person ("320" or "320.50") to paise. Anything else is null. */
export function rupeesToPaise(v: string): number | null {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(v.trim());
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0);
}
const wholeNumber = (v: string, max: number): number | null => (/^\d{1,9}$/.test(v.trim()) && Number(v) <= max ? Number(v) : null);

/** Reads and checks the product form. Every number is parsed here, on the server. Nothing from the browser is trusted. */
export function parseProductForm(f: FormData): { ok: true; value: ProductInput } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const name = text(f, "name");
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 120) errors.name = "Keep the name under 120 characters.";
  const categoryId = text(f, "categoryId");
  if (!/^\d{1,18}$/.test(categoryId)) errors.categoryId = "Choose a category.";
  const spice = wholeNumber(text(f, "spiceLevel") || "0", 3);
  if (spice === null) errors.spiceLevel = "Spice level is 0 to 3.";
  const limits: [string, number][] = [["shortLine", 200], ["description", 4000], ["ingredients", 2000], ["allergens", 1000], ["shelfLife", 300], ["storage", 1000]];
  const t: Record<string, string> = {};
  for (const [k, max] of limits) {
    t[k] = text(f, k);
    if (t[k].length > max) errors[k] = `Keep this under ${max} characters.`;
  }
  const ids = f.getAll("sizeId"), labels = f.getAll("sizeLabel"), grams = f.getAll("sizeGrams");
  const prices = f.getAll("sizePrice"), stocks = f.getAll("sizeStock"), actives = f.getAll("sizeActive");
  const sizes: SizeInput[] = [];
  const seen = new Set<string>();
  if (labels.length > MAX_SIZES) errors.sizes = `A product can have at most ${MAX_SIZES} sizes.`;
  for (let i = 0; i < Math.min(labels.length, MAX_SIZES); i++) {
    const label = String(labels[i] ?? "").trim();
    const g = wholeNumber(String(grams[i] ?? ""), 100000);
    const p = rupeesToPaise(String(prices[i] ?? ""));
    const s = wholeNumber(String(stocks[i] ?? ""), 1000000);
    const rowId = String(ids[i] ?? "");
    const blank = !label && !String(grams[i] ?? "").trim() && !String(prices[i] ?? "").trim() && !rowId;
    if (blank) continue; // an untouched extra row
    const n = `Size ${i + 1}`;
    if (!label || label.length > 40) errors[`size${i}`] = `${n}: enter a label such as “300 g” (40 characters at most).`;
    else if (seen.has(label.toLowerCase())) errors[`size${i}`] = `${n}: two sizes cannot have the same label.`;
    else if (g === null || g < 1) errors[`size${i}`] = `${n}: grams must be a whole number above 0.`;
    else if (p === null) errors[`size${i}`] = `${n}: price must be a number in rupees, like 320 or 320.50. It cannot be negative.`;
    else if (s === null) errors[`size${i}`] = `${n}: stock must be a whole number, 0 or more.`;
    else if (rowId && !/^\d{1,18}$/.test(rowId)) errors[`size${i}`] = `${n}: this row is not valid. Reload the page.`;
    else {
      sizes.push({ id: rowId || undefined, label, grams: g, pricePaise: p, stock: s, active: actives.includes(String(i)) });
      seen.add(label.toLowerCase());
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, categoryId, shortLine: t.shortLine!, description: t.description!, ingredients: t.ingredients!, allergens: t.allergens!, shelfLife: t.shelfLife!, storage: t.storage!, spiceLevel: spice!, sizes } };
}

export function slugify(s: string, fallback = "item"): string {
  const out = s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return out || fallback;
}

/** First free slug: "name", then "name-2", "name-3"... The unique column still has the last word if two saves race. */
export async function uniqueSlug(sql: Sql | TransactionSql, table: "products" | "categories", base: string): Promise<string> {
  const rows = await sql`select slug from ${sql(table)} where slug = ${base} or slug like ${base.replace(/[\\%_]/g, "\\$&") + "-%"}`;
  const taken = new Set(rows.map((r) => r.slug as string));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

const code = (e: unknown) => (e as { code?: string }).code;

export type SaveResult = { ok: true; id: string } | { ok: false; errors: Errors };

/** Creates (no id) or updates a product and its sizes in one transaction. `photoUrl` undefined leaves the photo alone. */
export async function saveProduct(input: ProductInput, opts: { id?: string; photoUrl?: string | null } = {}, sql: Sql = getSql()): Promise<SaveResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await sql.begin(async (tx): Promise<SaveResult> => {
        const [cat] = await tx`select id from categories where id = ${input.categoryId} and status <> 'archived'`;
        if (!cat) return { ok: false, errors: { categoryId: "That category is not available. Choose another." } };
        let id = opts.id;
        if (id) {
          const [row] = await tx`
            update products set category_id = ${input.categoryId}, name = ${input.name}, short_line = ${input.shortLine},
              description = ${input.description}, ingredients = ${input.ingredients}, allergens = ${input.allergens},
              shelf_life = ${input.shelfLife}, storage = ${input.storage}, spice_level = ${input.spiceLevel},
              photo_url = case when ${opts.photoUrl !== undefined} then ${opts.photoUrl ?? null} else photo_url end, updated_at = now()
            where id = ${id} returning id`;
          if (!row) return { ok: false, errors: { form: "That product no longer exists." } };
        } else {
          const slug = await uniqueSlug(tx, "products", slugify(input.name, "product"));
          const [row] = await tx`
            insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, photo_url)
            values (${slug}, ${input.categoryId}, ${input.name}, ${input.shortLine}, ${input.description}, ${input.ingredients},
              ${input.allergens}, ${input.shelfLife}, ${input.storage}, ${input.spiceLevel}, ${opts.photoUrl ?? null}) returning id`;
          id = String(row!.id);
        }
        // Known limit: swapping the labels of two existing sizes in one save trips the unique (product_id, label)
        // check part-way through, so it reports "same label" although the final labels differ. Do it in two saves.
        // Sizes that exist are updated in place (orders point at them). Sizes are never deleted here; untick "on sale" instead.
        let sort = 0;
        for (const s of input.sizes) {
          if (s.id) {
            const [r] = await tx`
              update product_sizes set label = ${s.label}, grams = ${s.grams}, price_paise = ${s.pricePaise}, stock = ${s.stock}, active = ${s.active}, sort = ${sort}
              where id = ${s.id} and product_id = ${id} returning id`;
            if (!r) return { ok: false, errors: { sizes: "A size on this page no longer exists. Reload the page." } };
          } else {
            await tx`insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
              values (${id}, ${s.label}, ${s.grams}, ${s.pricePaise}, ${s.stock}, ${sort}, ${s.active})`;
          }
          sort++;
        }
        return { ok: true, id: String(id) };
      });
    } catch (e) {
      if (code(e) === "23505") {
        const detail = String((e as { constraint_name?: string }).constraint_name ?? "");
        if (detail.includes("slug")) continue; // lost a race for the slug; pick the next one
        return { ok: false, errors: { sizes: "Two sizes cannot have the same label." } };
      }
      throw e;
    }
  }
  return { ok: false, errors: { form: "Could not save. Try again." } };
}

export type StatusResult = { ok: true } | { ok: false; error: string };

/** draft/hidden/published moves. Publishing needs a size that is on sale. Archived products can only go back to draft. */
export async function setProductStatus(id: string, to: Exclude<ProductStatus, "archived">, sql: Sql = getSql()): Promise<StatusResult> {
  if (!/^\d{1,18}$/.test(id)) return { ok: false, error: "That product no longer exists." };
  if (to === "published") {
    const [ok] = await sql`select 1 from product_sizes where product_id = ${id} and active limit 1`;
    if (!ok) return { ok: false, error: "Add at least one size that is on sale before publishing." };
  }
  const rows = await sql`update products set status = ${to}, updated_at = now() where id = ${id} and (status <> 'archived' or ${to} = 'draft') returning id`;
  return rows.length ? { ok: true } : { ok: false, error: "That product no longer exists, or it is archived and can only go back to draft." };
}

/** A product that is in any order (or a saved gift box) is archived so orders stay readable. Otherwise it is deleted. */
export async function deleteProduct(id: string, sql: Sql = getSql()): Promise<{ ok: true; result: "deleted" | "archived" } | { ok: false; error: string }> {
  if (!/^\d{1,18}$/.test(id)) return { ok: false, error: "That product no longer exists." };
  const archive = async () => {
    const rows = await sql`update products set status = 'archived', updated_at = now() where id = ${id} returning id`;
    return rows.length ? ({ ok: true, result: "archived" } as const) : ({ ok: false, error: "That product no longer exists." } as const);
  };
  try {
    const r = await sql.begin(async (tx) => {
      const [used] = await tx`
        select 1 from product_sizes s where s.product_id = ${id}
          and (exists (select 1 from order_items i where i.size_id = s.id) or exists (select 1 from gift_box_items g where g.size_id = s.id)) limit 1`;
      if (used) return "archive" as const;
      await tx`delete from product_sizes where product_id = ${id}`;
      const rows = await tx`delete from products where id = ${id} returning id`;
      return rows.length ? ("deleted" as const) : ("missing" as const);
    });
    if (r === "archive") return archive();
    if (r === "missing") return { ok: false, error: "That product no longer exists." };
    return { ok: true, result: "deleted" };
  } catch (e) {
    if (code(e) === "23503") return archive(); // an order claimed a size while we were deleting: the database says no, so archive
    throw e;
  }
}

export type AdminProductRow = { id: string; name: string; slug: string; status: ProductStatus; categoryName: string; photoUrl: string | null; minPaise: number | null; stock: number };

export async function listAdminProducts(filter: { q?: string; status?: string } = {}, sql: Sql = getSql()): Promise<AdminProductRow[]> {
  const q = filter.q?.trim();
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const status = (PRODUCT_STATUSES as readonly string[]).includes(filter.status ?? "") ? filter.status : null;
  const rows = await sql`
    select p.id, p.name, p.slug, p.status, p.photo_url, c.name as category_name,
      (select min(price_paise) from product_sizes s where s.product_id = p.id and s.active) as min_paise,
      coalesce((select sum(stock) from product_sizes s where s.product_id = p.id and s.active), 0)::int as stock
    from products p join categories c on c.id = p.category_id
    where true ${status ? sql`and p.status = ${status}` : sql``} ${like ? sql`and (p.name ilike ${like} or p.slug ilike ${like})` : sql``}
    order by p.updated_at desc, p.id desc`;
  return rows.map((r) => ({ id: String(r.id), name: r.name, slug: r.slug, status: r.status, categoryName: r.category_name, photoUrl: r.photo_url, minPaise: r.min_paise === null ? null : Number(r.min_paise), stock: r.stock }));
}

export type AdminProduct = Omit<ProductInput, "sizes"> & { id: string; slug: string; status: ProductStatus; photoUrl: string | null; sizes: (SizeInput & { id: string })[] };

export async function getAdminProduct(id: string, sql: Sql = getSql()): Promise<AdminProduct | null> {
  if (!/^\d{1,18}$/.test(id)) return null;
  const [p] = await sql`select * from products where id = ${id}`;
  if (!p) return null;
  const sizes = await sql`select id, label, grams, price_paise, stock, active from product_sizes where product_id = ${id} order by sort, id`;
  return {
    id: String(p.id), slug: p.slug, status: p.status, photoUrl: p.photo_url, name: p.name, categoryId: String(p.category_id), shortLine: p.short_line,
    description: p.description, ingredients: p.ingredients, allergens: p.allergens, shelfLife: p.shelf_life, storage: p.storage, spiceLevel: p.spice_level,
    sizes: sizes.map((s) => ({ id: String(s.id), label: s.label, grams: s.grams, pricePaise: Number(s.price_paise), stock: s.stock, active: s.active })),
  };
}
