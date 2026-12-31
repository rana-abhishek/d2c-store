import type { Sql, TransactionSql } from "postgres";
import { sampleRowsSql } from "./sample-sql";
import { categories, discountCodes, products, settings } from "./catalog";

/**
 * Writes the canonical sample store in one transaction. Safe to run again: every row is matched by its
 * natural key and reset to the seed values (so it also undoes edits to seeded rows). Rows that are not
 * part of the seed are left alone.
 */
export async function applyCatalogSeed(sql: Sql) {
  await sql.begin((tx) => applySeedRows(tx));
}

/** The seed writes, for a caller that already holds a transaction (the owner's "Restore original store"). */
export async function applySeedRows(tx: TransactionSql) {
  {
    for (const c of categories) {
      await tx`insert into categories (slug, name, hindi_name, sort, status)
        values (${c.slug}, ${c.name}, ${c.hindiName}, ${c.sort}, 'visible')
        on conflict (slug) do update set name = excluded.name, hindi_name = excluded.hindi_name, sort = excluded.sort, status = 'visible'`;
    }
    for (const p of products) {
      const [row] = await tx`insert into products (slug, category_id, name, short_line, description, ingredients, allergens, shelf_life, storage, spice_level, status, pack_art)
        values (${p.slug}, (select id from categories where slug = ${p.category}), ${p.name}, ${p.shortLine}, ${p.description}, ${p.ingredients},
          ${p.allergens}, ${p.shelfLife}, ${p.storage}, ${p.spiceLevel}, 'published', ${p.packArt})
        on conflict (slug) do update set category_id = excluded.category_id, name = excluded.name, short_line = excluded.short_line,
          description = excluded.description, ingredients = excluded.ingredients, allergens = excluded.allergens, shelf_life = excluded.shelf_life,
          storage = excluded.storage, spice_level = excluded.spice_level, status = 'published', pack_art = excluded.pack_art, updated_at = now()
        returning id`;
      if (!row) throw new Error(`seed: product ${p.slug} not written`);
      for (const [i, s] of p.sizes.entries()) {
        await tx`insert into product_sizes (product_id, label, grams, price_paise, stock, sort, active)
          values (${row.id}, ${s.label}, ${s.grams}, ${s.pricePaise}, ${s.stock}, ${i}, true)
          on conflict (product_id, label) do update set grams = excluded.grams, price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true`;
      }
    }
    for (const [key, value] of Object.entries(settings)) {
      await tx`insert into settings (key, value) values (${key}, ${tx.json(value as never)})
        on conflict (key) do update set value = excluded.value`;
    }
    for (const d of discountCodes) {
      await tx`insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, active)
        values (${d.code}, ${d.kind}, ${d.value}, ${d.minSubtotalPaise}, ${d.startsAt}, ${d.endsAt}, ${d.active})
        on conflict (code) do update set kind = excluded.kind, value = excluded.value, min_subtotal_paise = excluded.min_subtotal_paise,
          starts_at = excluded.starts_at, ends_at = excluded.ends_at, active = excluded.active`;
    }
  }
}

/**
 * Inserts the sample shopper, fixture shoppers, their addresses and orders (dates relative to now), using the same
 * SQL as migration 007 so the two cannot drift. Needs the seed catalogue and an empty shoppers/orders set.
 */
export async function applySampleRows(tx: TransactionSql) {
  await tx.unsafe(sampleRowsSql());
}
