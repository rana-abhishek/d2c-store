import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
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

const rejects = (p: PromiseLike<unknown>, code: string | string[]) =>
  expect(Promise.resolve(p)).rejects.toSatisfy((e: { code?: string }) => [code].flat().includes(e.code ?? ""));
// RESTRICT raises restrict_violation or foreign_key_violation depending on the Postgres version.
const UNIQUE = "23505", CHECK = "23514", RESTRICT = ["23001", "23503"];
const first = <T>(rows: T[]): T => {
  if (!rows[0]) throw new Error("expected a row");
  return rows[0];
};

async function seedSize(stock = 5) {
  const c = first(await sql`insert into categories (slug, name) values (${"c" + Math.random()}, 'Pickles') returning id`);
  const p = first(await sql`insert into products (slug, category_id, name) values (${"p" + Math.random()}, ${c.id}, 'Mango') returning id`);
  const s = first(await sql`insert into product_sizes (product_id, label, grams, price_paise, stock) values (${p.id}, '250 g', 250, 29900, ${stock}) returning id`);
  return { productId: p.id as string, sizeId: s.id as string };
}

it("creates every store table", async () => {
  const rows = await sql`select table_name from information_schema.tables where table_schema = 'public'`;
  const names = rows.map((r) => r.table_name);
  for (const t of ["categories", "products", "product_sizes", "shoppers", "shopper_sessions", "addresses", "cart_lines",
    "gift_boxes", "gift_box_items", "discount_codes", "orders", "order_items", "admins", "admin_sessions", "rate_limits", "settings"]) {
    expect(names).toContain(t);
  }
});

it("rejects negative stock and out-of-range spice", async () => {
  const { productId, sizeId } = await seedSize();
  await rejects(sql`update product_sizes set stock = -1 where id = ${sizeId}`, CHECK);
  await rejects(sql`update products set spice_level = 4 where id = ${productId}`, CHECK);
});

it("keeps emails unique case-insensitively and lower-cased", async () => {
  await sql`insert into shoppers (email, name, password_hash) values ('a@example.com', 'A', 'x')`;
  await rejects(sql`insert into shoppers (email, name, password_hash) values ('A@example.com', 'A', 'x')`, CHECK);
  await sql`insert into admins (email, name, role, password_hash) values ('o@example.com', 'O', 'owner', 'x')`;
  await rejects(sql`insert into admins (email, name, role, password_hash) values ('o@example.com', 'O', 'admin', 'x')`, UNIQUE);
});

it("keeps discount codes upper-case and valid", async () => {
  await rejects(sql`insert into discount_codes (code, kind, value) values ('lower', 'flat', 100)`, CHECK);
  await rejects(sql`insert into discount_codes (code, kind, value) values ('BIG', 'percent', 101)`, CHECK);
  await sql`insert into discount_codes (code, kind, value) values ('OK10', 'percent', 10)`;
  await rejects(sql`insert into discount_codes (code, kind, value) values ('OK10', 'flat', 100)`, UNIQUE);
});

it("holds a cart line as a size or a gift box, not both or neither", async () => {
  const { sizeId } = await seedSize();
  const sh = first(await sql`insert into shoppers (email, name, password_hash) values (${"s" + Math.random() + "@example.com"}, 'S', 'x') returning id`);
  const box = first(await sql`insert into gift_boxes (shopper_id, box_key) values (${sh.id}, 'box-4') returning id`);
  await sql`insert into gift_box_items (gift_box_id, size_id, qty) values (${box.id}, ${sizeId}, 2)`;
  await sql`insert into cart_lines (shopper_id, gift_box_id, qty) values (${sh.id}, ${box.id}, 1)`;
  await rejects(sql`insert into cart_lines (shopper_id, qty) values (${sh.id}, 1)`, CHECK);
  await rejects(sql`insert into cart_lines (shopper_id, size_id, gift_box_id, qty) values (${sh.id}, ${sizeId}, ${box.id}, 1)`, CHECK);
});

it("never erases a product that is in a past order", async () => {
  const { productId, sizeId } = await seedSize();
  const o = first(await sql`insert into orders (order_number, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, payment_method, subtotal_paise, total_paise)
    values (${"KL" + Math.random()}, 'b@example.com', '9000000000', 'B', 'Street', 'Pune', 'MH', '411001', 'cod', 29900, 29900) returning id`);
  await sql`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty) values (${o.id}, ${sizeId}, 'Mango', '250 g', 29900, 1)`;
  await rejects(sql`delete from product_sizes where id = ${sizeId}`, RESTRICT);
  await rejects(sql`delete from products where id = ${productId}`, RESTRICT);
  await rejects(sql`update orders set status = 'lost' where id = ${o.id}`, CHECK);
  await sql`update products set status = 'archived' where id = ${productId}`;
});

it("rejects an unknown payment method", async () => {
  await rejects(sql`insert into orders (order_number, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, payment_method, subtotal_paise, total_paise)
    values ('KLX1', 'c@example.com', '9', 'C', 'S', 'P', 'M', '411001', 'cash', 1, 1)`, CHECK);
});

it("saves a gift box note up to 200 characters and a cart discount code in capitals", async () => {
  const sh = first(await sql`insert into shoppers (email, name, password_hash) values (${"n" + Math.random() + "@example.com"}, 'N', 'x') returning id`);
  const box = first(await sql`insert into gift_boxes (shopper_id, box_key) values (${sh.id}, 'box-4') returning id`);
  expect(first(await sql`select note from gift_boxes where id = ${box.id}`).note).toBe("");
  await sql`update gift_boxes set note = ${"x".repeat(200)} where id = ${box.id}`;
  await rejects(sql`update gift_boxes set note = ${"x".repeat(201)} where id = ${box.id}`, CHECK);
  expect(first(await sql`select cart_discount_code as c from shoppers where id = ${sh.id}`).c).toBeNull();
  await sql`update shoppers set cart_discount_code = 'WELCOME10' where id = ${sh.id}`;
  await rejects(sql`update shoppers set cart_discount_code = 'welcome10' where id = ${sh.id}`, CHECK);
});
