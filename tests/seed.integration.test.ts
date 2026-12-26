import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { categories, discountCodes, products, settings } from "../src/server/seed/catalog";
import { renderSeedSql } from "../src/server/seed/sql";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url); // runs migration 003 too
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

async function snapshot(s: Sql) {
  const q = async (text: string) => JSON.stringify(await s.unsafe(text));
  return {
    categories: await q("select slug, name, hindi_name, sort, status from categories order by slug"),
    products: await q(`select p.slug, c.slug as cat, p.name, p.short_line, p.description, p.ingredients, p.allergens, p.shelf_life, p.storage,
      p.spice_level, p.status, p.pack_art, p.photo_url from products p join categories c on c.id = p.category_id order by p.slug`),
    sizes: await q("select p.slug, s.label, s.grams, s.price_paise, s.stock, s.sort, s.active from product_sizes s join products p on p.id = s.product_id order by p.slug, s.sort"),
    settings: await q("select key, value from settings order by key"),
    codes: await q("select code, kind, value, min_subtotal_paise, starts_at, ends_at, active from discount_codes order by code"),
  };
}

it("keeps 003_seed_catalog.sql in step with the TypeScript data", () => {
  const file = readFileSync(join(process.cwd(), "db", "migrations", "003_seed_catalog.sql"), "utf8");
  expect(file).toBe(renderSeedSql());
});

it("the SQL migration loads the sample store", async () => {
  const cats = await sql`select slug from categories order by sort`;
  expect(cats.map((c) => c.slug)).toEqual(categories.map((c) => c.slug));
  const [row] = await sql`select count(*)::int as n from products where status = 'published'`;
  const n = row?.n;
  expect(n).toBe(products.length);
  expect(Object.keys(settings)).toEqual(expect.arrayContaining(["free_delivery_min_paise", "delivery_fee_paise", "gift_boxes", "pin_zones"]));
  expect((await sql`select 1 from discount_codes`).length).toBe(discountCodes.length);
  const stocks = (await sql`select stock from product_sizes`).map((r) => r.stock);
  expect(stocks).toContain(1);
  expect(stocks).toContain(0);
});

it("applyCatalogSeed gives exactly the same data as the SQL migration, and is idempotent", async () => {
  const fromSql = await snapshot(sql);
  await applyCatalogSeed(sql);
  await applyCatalogSeed(sql);
  expect(await snapshot(sql)).toEqual(fromSql);
});

it("applyCatalogSeed restores edited seed rows", async () => {
  await sql`update product_sizes set stock = 999, price_paise = 1 where label = '300 g'`;
  await sql`update products set status = 'hidden' where slug = 'garlic-pickle'`;
  await sql`update categories set status = 'hidden' where slug = 'snacks'`;
  const before = await snapshot(sql);
  await applyCatalogSeed(sql);
  const after = await snapshot(sql);
  expect(after).not.toEqual(before);
  await sql`delete from settings`;
  await applyCatalogSeed(sql);
  const [row] = await sql`select count(*)::int as n from settings`;
  const n = row?.n;
  expect(n).toBe(Object.keys(settings).length);
});

it("has one expired discount code and valid pin zones covering digits 1-9 and 0", () => {
  const now = Date.now();
  expect(discountCodes.filter((d) => d.endsAt && Date.parse(d.endsAt) < now)).toHaveLength(1);
  const zones = settings.pin_zones as { firstDigits: string[]; minDays: number; maxDays: number }[];
  expect(zones.flatMap((z) => z.firstDigits).sort().join("")).toBe("0123456789");
  for (const z of zones) expect(z.minDays >= 2 && z.maxDays <= 7 && z.minDays <= z.maxDays).toBe(true);
});
