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

it("lets a shopper have no password but keeps admins password-only", async () => {
  const nullable = async (t: string) =>
    first(await sql`select is_nullable from information_schema.columns where table_schema = 'public' and table_name = ${t} and column_name = 'password_hash'`).is_nullable;
  expect(await nullable("shoppers")).toBe("YES");
  expect(await nullable("admins")).toBe("NO");
  await sql`insert into shoppers (email, name) values ('g@example.com', 'G')`;
  await rejects(sql`insert into admins (email, name, role) values ('np@example.com', 'N', 'admin')`, "23502");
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

it("keeps an order's gift box note, checkout token and simulated payment reference", async () => {
  const { sizeId } = await seedSize();
  const order = (n: string, extra: string | null, token: string | null, ref: string | null) => sql`insert into orders
    (order_number, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, payment_method, subtotal_paise, total_paise, checkout_token, payment_ref)
    values (${n}, 'd@example.com', '9', 'D', 'S', 'P', 'M', '411001', 'upi', 1, 1, ${token}, ${ref}) returning id`;
  const token = "11111111-1111-4111-8111-111111111111";
  const o = first(await order("KLT1", null, token, "SIM-UPI-7Q3K"));
  await rejects(order("KLT2", null, token, null), UNIQUE);
  await order("KLT3", null, null, null);
  await order("KLT4", null, null, null);
  await rejects(order("KLT5", null, null, "x".repeat(41)), CHECK);
  await order("KLT6", null, null, "x".repeat(40));
  const item = (note: string | null) => sql`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_note)
    values (${o.id}, ${sizeId}, 'Mango', '250 g', 29900, 1, 1, 'Box of 3 jars', ${note})`;
  await item(null);
  await item("x".repeat(200));
  await rejects(item("x".repeat(201)), CHECK);
});
