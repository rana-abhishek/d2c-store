import { categories, discountCodes, products, settings } from "./catalog";

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const ts = (s: string | null) => (s === null ? "null" : `${q(s)}::timestamptz`);

/** Renders the seed as plain SQL with the same effect as `applyCatalogSeed`. Output is deterministic. */
export function renderSeedSql(): string {
  const out: string[] = [
    "-- GENERATED from src/server/seed/catalog.ts by scripts/gen-seed-sql.mts. Do not edit by hand.",
    "-- First load of the sample store. A test fails if this file and the TypeScript data drift apart.",
    "",
  ];
  for (const c of categories) {
    out.push(`insert into categories (slug, name, hindi_name, sort, status) values (${q(c.slug)}, ${q(c.name)}, ${q(c.hindiName)}, ${c.sort}, 'visible')
  on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible';`);
  }
  for (const p of products) {
    out.push("", `insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
  values (${q(p.slug)}, (select id from categories where slug = ${q(p.category)}), ${q(p.name)}, ${q(p.shortLine)}, ${q(p.description)}, ${q(p.ingredients)},
    ${q(p.allergens)}, ${q(p.shelfLife)}, ${q(p.storage)}, ${p.spiceLevel}, 'published', ${q(p.packArt)})
  on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
    description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
    storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now();`);
    for (const [i, s] of p.sizes.entries()) {
      out.push(`insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
  values ((select id from products where slug = ${q(p.slug)}), ${q(s.label)}, ${s.grams}, ${s.pricePaise}, ${s.stock}, ${i}, true)
  on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;`);
    }
  }
  out.push("");
  for (const [key, value] of Object.entries(settings)) {
    out.push(`insert into settings (key, value) values (${q(key)}, ${q(JSON.stringify(value))}::jsonb)
  on conflict (key) do update set value = excluded.value;`);
  }
  out.push("");
  for (const d of discountCodes) {
    out.push(`insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, active)
  values (${q(d.code)}, ${q(d.kind)}, ${d.value}, ${d.minSubtotalPaise}, ${ts(d.startsAt)}, ${ts(d.endsAt)}, ${d.active})
  on conflict (code) do update set kind = excluded.kind, value = excluded.value, min_subtotal_paise = excluded.min_subtotal_paise,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, active = excluded.active;`);
  }
  return out.join("\n") + "\n";
}
