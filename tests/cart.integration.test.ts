import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { addToCart, cartCount, getCart, MAX_QTY, priceCart, removeLine, setLineQty } from "../src/server/cart";
import { checkCode, findCode, saveCode } from "../src/server/discount";
import { createShopper } from "../src/server/auth/shoppers";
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

let me = "";
let other = "";
beforeEach(async () => {
  await applyCatalogSeed(sql);
  await sql`truncate shoppers restart identity cascade`;
  me = await createShopper({ email: "meera@example.com", name: "Meera", passwordHash: "h" }, sql);
  other = await createShopper({ email: "dev@example.com", name: "Dev", passwordHash: "h" }, sql);
});

/** An active size of a published product, with a known price and stock. */
async function size(stock = 50, price = 30_000) {
  const [s] = await sql`select s.id from product_sizes s join products p on p.id = s.product_id
    where s.active and p.status = 'published' order by s.id limit 1`;
  await sql`update product_sizes set stock = ${stock}, price_paise = ${price} where id = ${s!.id}`;
  return String(s!.id);
}

it("adds a line, and adding again raises the quantity", async () => {
  const id = await size();
  expect(await addToCart(me, id, "2", sql)).toMatchObject({ ok: true, qty: 2 });
  expect(await addToCart(me, id, "3", sql)).toMatchObject({ ok: true, qty: 5 });
  expect(await cartCount(me, sql)).toBe(5);
  expect(await cartCount(other, sql)).toBe(0);
});

it("refuses a quantity outside 1 to 10 and ids that are not ids", async () => {
  const id = await size();
  for (const q of ["0", "11", "-1", "1.5", "abc", "", null, 3]) {
    expect(await addToCart(me, id, q, sql)).toMatchObject({ ok: false, reason: "invalid" });
  }
  for (const bad of ["0", "-4", "1; drop table cart_lines", "", null]) {
    expect(await addToCart(me, bad, "1", sql)).toMatchObject({ ok: false, reason: "invalid" });
  }
  expect(await cartCount(me, sql)).toBe(0);
});

it("clamps the quantity to the stock and to 10", async () => {
  const id = await size(3);
  expect(await addToCart(me, id, "5", sql)).toMatchObject({ ok: true, qty: 3, clamped: true });
  expect(await addToCart(me, id, "1", sql)).toMatchObject({ ok: true, qty: 3, clamped: true });
  const big = await size(100);
  await sql`delete from cart_lines`;
  expect(await addToCart(me, big, "10", sql)).toMatchObject({ ok: true, qty: 10 });
  expect(await addToCart(me, big, "10", sql)).toMatchObject({ ok: true, qty: MAX_QTY, clamped: true });
});

it("cannot add a sold-out size, an inactive size, or a hidden product or category", async () => {
  const id = await size(0);
  expect(await addToCart(me, id, "1", sql)).toMatchObject({ ok: false, reason: "unavailable" });
  await sql`update product_sizes set stock = 5 where id = ${id}`;
  await sql`update product_sizes set active = false where id = ${id}`;
  expect(await addToCart(me, id, "1", sql)).toMatchObject({ ok: false, reason: "unavailable" });
  await sql`update product_sizes set active = true where id = ${id}`;
  await sql`update products set status = 'hidden' where id = (select product_id from product_sizes where id = ${id})`;
  expect(await addToCart(me, id, "1", sql)).toMatchObject({ ok: false, reason: "unavailable" });
  await sql`update products set status = 'published' where id = (select product_id from product_sizes where id = ${id})`;
  await sql`update categories set status = 'hidden' where id = (select p.category_id from product_sizes s join products p on p.id = s.product_id where s.id = ${id})`;
  expect(await addToCart(me, id, "1", sql)).toMatchObject({ ok: false, reason: "unavailable" });
  expect(await cartCount(me, sql)).toBe(0);
});

it("ignores any price from the browser: the action takes only ids and quantities", async () => {
  const id = await size(10, 30_000);
  // The server function has no price argument, so extra values are not read at all.
  await (addToCart as unknown as (...a: unknown[]) => Promise<unknown>)(me, id, "1", sql, { pricePaise: 1 });
  const cart = await getCart(me, sql);
  expect(cart.items[0]?.unitPaise).toBe(30_000);
  expect(cart.subtotalPaise).toBe(30_000);
});

it("the cart total matches the pure pricing function", async () => {
  const id = await size(50, 30_000);
  await addToCart(me, id, "2", sql);
  await sql`insert into discount_codes (code, kind, value, min_subtotal_paise) values ('KAIRI10', 'percent', 10, 0)`;
  await saveCode(me, "KAIRI10", sql);
  const cart = await getCart(me, sql, new Date());
  const expected = priceCart({
    lineTotals: [60_000],
    code: await findCode("KAIRI10", sql),
    freeDeliveryMinPaise: cart.freeDeliveryMinPaise,
    deliveryFeePaise: cart.deliveryFeePaise,
    now: new Date(),
  });
  expect(cart).toMatchObject({ subtotalPaise: 60_000, discountPaise: 6_000, deliveryPaise: expected.deliveryPaise, totalPaise: expected.totalPaise, codeApplied: true });
  expect(cart.totalPaise).toBe(60_000 - 6_000 + cart.deliveryFeePaise);
});

it("leaves lines for hidden products out of the totals and says why; reduces a quantity above the stock", async () => {
  const id = await size(10, 30_000);
  await addToCart(me, id, "4", sql);
  await sql`update product_sizes set stock = 2 where id = ${id}`;
  let cart = await getCart(me, sql);
  expect(cart.items[0]).toMatchObject({ qty: 2, requestedQty: 4, available: true });
  expect(cart.items[0]?.note).toContain("Only 2 left");
  expect(cart.subtotalPaise).toBe(60_000);
  await sql`update products set status = 'draft' where id = (select product_id from product_sizes where id = ${id})`;
  cart = await getCart(me, sql);
  expect(cart.items[0]).toMatchObject({ available: false, note: "No longer available" });
  expect(cart.subtotalPaise).toBe(0);
  expect(cart.totalPaise).toBe(0);
});

it("an inactive size shows as no longer available", async () => {
  const id = await size();
  await addToCart(me, id, "1", sql);
  await sql`update product_sizes set active = false where id = ${id}`;
  expect((await getCart(me, sql)).items[0]).toMatchObject({ available: false, note: "No longer available" });
});

it("refuses expired, not-yet-valid, inactive and used-up codes, and re-checks the saved code on each read", async () => {
  const id = await size(50, 30_000);
  await addToCart(me, id, "1", sql);
  const make = (code: string, extra: string) =>
    sql.unsafe(`insert into discount_codes (code, kind, value, ${extra.split("=")[0]}) values ('${code}', 'percent', 10, ${extra.split("=")[1]})`);
  await make("OLD", "ends_at='2020-01-01T00:00:00Z'");
  await make("SOON", "starts_at='2999-01-01T00:00:00Z'");
  await make("OFF", "active=false");
  await sql`insert into discount_codes (code, kind, value, max_uses, used_count) values ('GONE', 'percent', 10, 1, 1)`;
  for (const c of ["OLD", "SOON", "OFF", "GONE"]) {
    const row = await findCode(c, sql);
    expect(checkCode(row!, 30_000, new Date()).ok).toBe(false);
  }
  expect(await findCode("NOPE", sql)).toBeNull();
  // Saved while valid, then it stops being valid: the cart drops it and explains.
  await sql`insert into discount_codes (code, kind, value) values ('LIVE', 'percent', 10)`;
  await saveCode(me, "LIVE", sql);
  expect(await getCart(me, sql)).toMatchObject({ discountPaise: 3_000, codeApplied: true, codeProblem: null });
  await sql`update discount_codes set active = false where code = 'LIVE'`;
  expect(await getCart(me, sql)).toMatchObject({ discountPaise: 0, codeApplied: false, code: "LIVE", codeProblem: "This code is not active." });
  await saveCode(me, null, sql);
  expect((await getCart(me, sql)).code).toBeNull();
});

it("charges delivery below the limit and not at it", async () => {
  const id = await size(50, 99_900);
  await addToCart(me, id, "1", sql);
  expect(await getCart(me, sql)).toMatchObject({ deliveryPaise: 0, totalPaise: 99_900, freeDeliveryGapPaise: 0 });
  await sql`update product_sizes set price_paise = 99_899 where id = ${id}`;
  expect(await getCart(me, sql)).toMatchObject({ deliveryPaise: 7_900, freeDeliveryGapPaise: 1 });
});

it("sets quantity and removes lines for the owner only", async () => {
  const id = await size(4);
  await addToCart(me, id, "1", sql);
  const lineId = String((await getCart(me, sql)).items[0]!.lineId);
  expect(await setLineQty(other, lineId, "3", sql)).toBe(false);
  expect(await removeLine(other, lineId, sql)).toBe(false);
  expect(await setLineQty(me, lineId, "9", sql)).toBe(true);
  expect((await getCart(me, sql)).items[0]?.requestedQty).toBe(4); // held to the stock
  expect(await setLineQty(me, lineId, "0", sql)).toBe(false);
  expect(await removeLine(me, lineId, sql)).toBe(true);
  expect((await getCart(me, sql)).items).toHaveLength(0);
});

it("two adds at once cannot go past the stock", async () => {
  const id = await size(3);
  await Promise.all([1, 2, 3, 4].map(() => addToCart(me, id, "2", sql)));
  expect((await getCart(me, sql)).items[0]?.requestedQty).toBe(3);
});

it("prices a gift box line, and removing it removes the whole box", async () => {
  const sizes = await sql`select s.id, s.price_paise from product_sizes s join products p on p.id = s.product_id join categories c on c.id = p.category_id
    where s.active and p.status = 'published' and c.slug in ('pickles', 'chutneys') order by s.id limit 3`;
  await sql`update product_sizes set stock = 20 where id in ${sql(sizes.map((s) => s.id))}`;
  const [box] = await sql`insert into gift_boxes (shopper_id, box_key, note) values (${me}, 'box-3', 'Happy Diwali') returning id`;
  for (const s of sizes) await sql`insert into gift_box_items (gift_box_id, size_id, qty) values (${box!.id}, ${s.id}, 1)`;
  await sql`insert into cart_lines (shopper_id, gift_box_id, qty) values (${me}, ${box!.id}, 1)`;
  const jars = sizes.reduce((n, s) => n + Number(s.price_paise), 0);
  const cart = await getCart(me, sql);
  expect(cart.boxes[0]).toMatchObject({ label: "Box of 3 jars", note: "Happy Diwali", available: true, linePaise: jars + 12_000 });
  expect(cart.subtotalPaise).toBe(jars + 12_000);
  expect(await removeLine(me, cart.boxes[0]!.lineId, sql)).toBe(true);
  expect((await sql`select count(*)::int as n from gift_boxes`)[0]?.n).toBe(0);
  expect((await sql`select count(*)::int as n from gift_box_items`)[0]?.n).toBe(0);
});
