import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { getProductBySlug, listCategories, listProducts } from "../src/server/catalog";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
const reset = () => applyCatalogSeed(sql);
const slugs = async (f = {}) => (await listProducts(f, sql)).map((p) => p.slug);

it("lists visible categories in order", async () => {
  await reset();
  expect((await listCategories(sql)).map((c) => c.name)).toEqual(["Pickles", "Chutneys", "Spices", "Snacks"]);
});

it("never returns hidden or archived categories", async () => {
  await reset();
  await sql`update categories set status = 'hidden' where slug = 'spices'`;
  await sql`update categories set status = 'archived' where slug = 'snacks'`;
  expect((await listCategories(sql)).map((c) => c.slug)).toEqual(["pickles", "chutneys"]);
  await reset();
});

it("returns products with their sizes in order", async () => {
  await reset();
  const all = await listProducts({}, sql);
  expect(all).toHaveLength(10);
  const mango = all.find((p) => p.slug === "raw-mango-pickle")!;
  expect(mango.sizes.map((s) => s.label)).toEqual(["300 g", "500 g", "1 kg"]);
  expect(mango.sizes[0]).toMatchObject({ pricePaise: 32000, stock: 40 });
  expect(mango.categorySlug).toBe("pickles");
});

it.each(["draft", "hidden", "archived"])("never returns a %s product", async (status) => {
  await reset();
  await sql`update products set status = ${status} where slug = 'garlic-pickle'`;
  expect(await slugs()).not.toContain("garlic-pickle");
  expect(await getProductBySlug("garlic-pickle", sql)).toBeNull();
  expect(await slugs({ search: "garlic" })).toEqual([]);
  await reset();
});

it("never returns products in a hidden category", async () => {
  await reset();
  await sql`update categories set status = 'hidden' where slug = 'pickles'`;
  const list = await slugs();
  expect(list).toHaveLength(6);
  expect(list).not.toContain("raw-mango-pickle");
  expect(await getProductBySlug("raw-mango-pickle", sql)).toBeNull();
  expect(await slugs({ category: "pickles" })).toEqual([]);
  await reset();
});

it("leaves out inactive sizes", async () => {
  await reset();
  await sql`update product_sizes set active = false where label = '1 kg'`;
  expect((await getProductBySlug("raw-mango-pickle", sql))!.sizes.map((s) => s.label)).toEqual(["300 g", "500 g"]);
  await reset();
});

it("filters by category, spice level, price range and search", async () => {
  await reset();
  expect(await slugs({ category: "chutneys" })).toEqual(["tamarind-date-chutney", "sweet-mango-chutney"]);
  expect(await slugs({ spice: 3 })).toEqual(["stuffed-red-chilli-pickle"]);
  expect(await slugs({ spice: 0 })).toEqual(["ground-turmeric", "banana-chips"]);
  // 150-170 rupees: only the 200 g peanuts (150) and 180 g banana chips (160) have a size in range.
  expect(await slugs({ minPaise: 15000, maxPaise: 17000 })).toEqual(["masala-peanuts", "banana-chips"]);
  expect(await slugs({ maxPaise: 15000 })).toEqual(["masala-peanuts"]);
  // The chilli pickle's only size at or above ₹900 (1 kg) is sold out, so it must not match.
  expect(await slugs({ minPaise: 90000 })).toEqual(["raw-mango-pickle", "garam-masala", "ground-turmeric"]);
  expect(await slugs({ search: "  CHILLI " })).toContain("stuffed-red-chilli-pickle");
  expect(await slugs({ category: "pickles", spice: 2, search: "mango" })).toEqual(["raw-mango-pickle"]);
});

it("treats search text as data, not SQL or wildcards", async () => {
  await reset();
  expect(await slugs({ search: "'; drop table products; --" })).toEqual([]);
  expect(await slugs({ search: "%" })).toEqual([]);
  expect(await slugs({ search: "_" })).toEqual([]);
  expect(await slugs()).toHaveLength(10);
});

it("gets one product by slug, and null for an unknown slug", async () => {
  await reset();
  const p = await getProductBySlug("lime-ginger-pickle", sql);
  expect(p?.name).toBe("Lime & Ginger Pickle");
  expect(p?.sizes.map((s) => s.stock)).toEqual([35, 1]);
  expect(await getProductBySlug("nope", sql)).toBeNull();
});

it("shell categories drop a hidden category and keep the admin's order", async () => {
  await reset();
  const { buildMainNav, buildFooterColumns } = await import("../src/components/site/nav");
  const { listNavCategories } = await import("../src/server/catalog");
  await sql`update categories set status = 'hidden' where slug = 'chutneys'`;
  const nav = await listNavCategories(sql);
  const hrefs = [...buildMainNav(nav), ...buildFooterColumns(nav).flatMap((c) => c.links)].map((l) => l.href);
  expect(hrefs).not.toContain("/shop/chutneys");
  expect(hrefs).toEqual(expect.arrayContaining(["/shop/pickles", "/shop/spices", "/shop/snacks"]));
  await reset();
});

it("shell categories are empty, not an error, when the database is unreachable", async () => {
  const { listNavCategories } = await import("../src/server/catalog");
  const broken = (await import("postgres")).default("postgres://x:x@127.0.0.1:1/none", { connect_timeout: 1 });
  expect(await listNavCategories(broken)).toEqual([]);
  await broken.end();
});
