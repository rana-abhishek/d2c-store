import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import type { GiftBoxSetting } from "../src/lib/gift-box";
import { parseGiftSelection } from "../src/lib/gift-selection";
import { createShopper } from "../src/server/auth/shoppers";
import { addGiftBoxToCart } from "../src/server/gift-box-write";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
let shopperId: string;
const box3: GiftBoxSetting = { key: "box-3", label: "Box of 3 jars", jars: 3, pricePaise: 12000 };
const boxes = [box3];
let pickles: string[] = [];
let spice = "";

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
beforeEach(async () => {
  await sql`truncate shoppers restart identity cascade`;
  await sql`update product_sizes set stock = 10`;
  shopperId = await createShopper({ email: "meera@example.com", name: "Meera", passwordHash: "h" }, sql);
  const rows = await sql`select p.id::text as id, c.slug from products p join categories c on c.id = p.category_id where p.status = 'published' order by p.id`;
  pickles = rows.filter((r) => ["pickles", "chutneys"].includes(r.slug)).map((r) => r.id as string);
  spice = rows.find((r) => r.slug === "spices")!.id as string;
});

const counts = async () => {
  const [r] = await sql`select (select count(*) from gift_boxes)::int as boxes, (select count(*) from gift_box_items)::int as items, (select count(*) from cart_lines)::int as lines`;
  return r;
};
const sel = (jarIds: string[], note = "") => ({ boxKey: "box-3", jarIds, note });

it("a valid box writes the box, its jars and one cart line", async () => {
  const r = await addGiftBoxToCart(sql, shopperId, sel(pickles.slice(0, 3), "Happy new year"), boxes);
  expect(r.ok).toBe(true);
  expect(await counts()).toEqual({ boxes: 1, items: 3, lines: 1 });
  const [gb] = await sql`select box_key, note, shopper_id::text as shopper from gift_boxes`;
  expect(gb).toMatchObject({ box_key: "box-3", note: "Happy new year", shopper: shopperId });
  const [line] = await sql`select gift_box_id::text as gb, size_id, qty from cart_lines`;
  expect(line).toMatchObject({ size_id: null, qty: 1 });
});

it("refuses the wrong jar count and writes nothing", async () => {
  const r = await addGiftBoxToCart(sql, shopperId, sel(pickles.slice(0, 2)), boxes);
  expect(r).toMatchObject({ ok: false, code: "count" });
  expect(await counts()).toEqual({ boxes: 0, items: 0, lines: 0 });
});

it("refuses a product that is not a pickle or chutney", async () => {
  const r = await addGiftBoxToCart(sql, shopperId, sel([pickles[0]!, pickles[1]!, spice]), boxes);
  expect(r).toMatchObject({ ok: false, code: "category" });
  expect(await counts()).toEqual({ boxes: 0, items: 0, lines: 0 });
});

it("refuses a jar with no size in stock", async () => {
  await sql`update product_sizes set stock = 0 where product_id = ${pickles[0]!}`;
  const r = await addGiftBoxToCart(sql, shopperId, sel(pickles.slice(0, 3)), boxes);
  expect(r).toMatchObject({ ok: false, code: "out_of_stock" });
  expect(await counts()).toEqual({ boxes: 0, items: 0, lines: 0 });
});

it("refuses a note over 200 characters and an unknown product or box", async () => {
  expect(await addGiftBoxToCart(sql, shopperId, sel(pickles.slice(0, 3), "a".repeat(201)), boxes)).toMatchObject({ ok: false, code: "note" });
  expect(await addGiftBoxToCart(sql, shopperId, sel([pickles[0]!, pickles[1]!, "99999"]), boxes)).toMatchObject({ ok: false, code: "unavailable" });
  expect(await addGiftBoxToCart(sql, shopperId, { ...sel(pickles.slice(0, 3)), boxKey: "box-9" }, boxes)).toMatchObject({ ok: false, code: "unknown_box" });
  expect(await counts()).toEqual({ boxes: 0, items: 0, lines: 0 });
});

it("takes the price from the catalogue, not from the form", async () => {
  const form = new FormData();
  form.append("box", "box-3");
  pickles.slice(0, 3).forEach((id) => form.append("jar", id));
  form.append("price", "1");
  form.append("pricePaise", "1");
  const r = await addGiftBoxToCart(sql, shopperId, parseGiftSelection(form, boxes), boxes);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  const [sum] = await sql`
    select sum(s.price_paise)::int as jars from gift_box_items i join product_sizes s on s.id = i.size_id`;
  expect(r.totalPaise).toBe(Number(sum!.jars) + box3.pricePaise);
  expect(r.totalPaise).toBeGreaterThan(12000 + 1);
});
