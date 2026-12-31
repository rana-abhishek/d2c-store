import type { Sql } from "postgres";
import { applySampleRows, applySeedRows } from "../seed/apply";
import { categories, discountCodes, products, settings } from "../seed/catalog";

export const RESTORE_PHRASE = "RESTORE";
export const RESTORE_LIMIT = 3;
export const RESTORE_WINDOW_S = 60 * 60;

/**
 * Puts the store back as first built, in one transaction: seed catalogue, prices, stock, categories, codes and
 * settings; then the sample data (sample shopper, fictional shoppers, their addresses and orders) as fresh as the
 * first run, with dates relative to now. No carts, gift boxes, real shoppers or shopper sessions, and the sample
 * shopper comes back clean (no password, cart or sessions). Admin accounts and their sessions stay.
 * Anything an admin added that is not in the seed is removed. Orders go first because order lines hold sizes.
 */
export async function restoreOriginalStore(sql: Sql): Promise<void> {
  await sql.begin(async (tx) => {
    // Block other restores for the length of the reset.
    await tx`select pg_advisory_xact_lock(7332)`;
    await tx`delete from orders`; // order_items cascade
    await tx`delete from shoppers`; // sessions, addresses, gift boxes and cart lines cascade
    const list = (values: string[]) => tx`(select jsonb_array_elements_text(${tx.json(values as never)}::jsonb))`;
    await tx`delete from discount_codes where code not in ${list(discountCodes.map((d) => d.code))}`;
    await tx`delete from settings where key not in ${list(Object.keys(settings))}`;
    await tx`delete from product_sizes where product_id in (select id from products where slug not in ${list(products.map((p) => p.slug))})`;
    await tx`delete from products where slug not in ${list(products.map((p) => p.slug))}`;
    for (const p of products) {
      await tx`delete from product_sizes where product_id = (select id from products where slug = ${p.slug}) and label not in ${list(p.sizes.map((s) => s.label))}`;
    }
    await applySeedRows(tx);
    await applySampleRows(tx); // needs the seed products and sizes, and runs after the shoppers/orders delete
    // After seed rows: seed products are back in seed categories, so no product still points at an extra one.
    await tx`delete from categories where slug not in ${list(categories.map((c) => c.slug))}`;
  });
}
