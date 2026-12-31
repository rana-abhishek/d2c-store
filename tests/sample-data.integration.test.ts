import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { migrate } from "../src/server/migrate";
import { priceCart } from "../src/server/cart";
import { discountCodes, settings } from "../src/server/seed/catalog";
import { sampleOrders, sampleShoppers } from "../src/server/seed/sample";
import { renderSampleSql } from "../src/server/seed/sample-sql";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
const FILE = join(process.cwd(), "db", "migrations", "007_sample_shoppers_orders.sql");
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url); // applies every migration, including 007
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

const count = async (table: string) => ((await sql.unsafe(`select count(*)::int as n from ${table}`))[0]!.n as number);

it("keeps 007_sample_shoppers_orders.sql in step with sample.ts", () => {
  expect(readFileSync(FILE, "utf8")).toBe(renderSampleSql());
});

it("loads one sample shopper plus the fixture shoppers, all unable to log in", async () => {
  const rows = await sql`select email, password_hash, seed_role from shoppers`;
  expect(rows.filter((r) => r.seed_role === "sample_shopper")).toHaveLength(1);
  expect(rows.filter((r) => r.seed_role === "fixture")).toHaveLength(sampleShoppers.length - 1);
  expect(rows.length).toBe(sampleShoppers.length);
  for (const r of rows) {
    expect(r.email).toMatch(/@example\.com$/);
    expect(r.password_hash).toBeNull();
  }
  await expect(sql`insert into shoppers (email, name, seed_role) values ('second@example.com', 'x', 'sample_shopper')`).rejects.toThrow();
});

it("gives each shopper 1 or 2 addresses and the sample shopper 2", async () => {
  const rows = await sql`select s.seed_role, count(a.id)::int as n from shoppers s left join addresses a on a.shopper_id = s.id group by s.id, s.seed_role`;
  for (const r of rows) {
    expect(r.n).toBeGreaterThanOrEqual(1);
    expect(r.n).toBeLessThanOrEqual(2);
  }
  expect(rows.find((r) => r.seed_role === "sample_shopper")!.n).toBe(2);
});

it("covers every status and payment method, with 30 to 40 orders, none a real person's number", async () => {
  const orders = await sql`select order_number, status, payment_method, phone from orders`;
  expect(orders.length).toBeGreaterThanOrEqual(30);
  expect(orders.length).toBeLessThanOrEqual(40);
  expect(new Set(orders.map((o) => o.status))).toEqual(new Set(["pending_payment", "placed", "packed", "shipped", "delivered", "cancelled", "payment_failed"]));
  expect(new Set(orders.map((o) => o.payment_method))).toEqual(new Set(["upi", "card", "netbanking", "cod"]));
  for (const o of orders) {
    expect(o.order_number).toMatch(/^SM-\d{4}$/); // the live generator makes KL-######
    expect(o.phone).toMatch(/^5\d{9}$/);
  }
  const addrPhones = await sql`select phone from addresses`;
  for (const a of addrPhones) expect(a.phone).toMatch(/^5\d{9}$/);
});

it("gives the sample shopper at least 4 orders in different statuses", async () => {
  const rows = await sql`select o.status from orders o join shoppers s on s.id = o.shopper_id where s.seed_role = 'sample_shopper'`;
  expect(rows.length).toBeGreaterThanOrEqual(4);
  expect(new Set(rows.map((r) => r.status)).size).toBeGreaterThanOrEqual(4);
});

it("spreads orders over the last 6 weeks with status timestamps in order", async () => {
  const rows = await sql`select status, now() - created_at as age, created_at, placed_at, packed_at, shipped_at, delivered_at, cancelled_at, payment_failed_at, now() as now from orders`;
  for (const r of rows) {
    expect(r.created_at.getTime()).toBeLessThanOrEqual(r.now.getTime());
    expect(r.created_at.getTime()).toBeGreaterThan(r.now.getTime() - 42 * 86_400_000);
    const t = (k: string) => (r[k] as Date | null)?.getTime() ?? null;
    const chain = ["created_at", "placed_at", "packed_at", "shipped_at", "delivered_at"].map(t);
    const present = chain.filter((x): x is number => x !== null);
    expect(present).toEqual([...present].sort((a, b) => a - b));
    for (const k of ["placed_at", "packed_at", "shipped_at", "delivered_at", "cancelled_at", "payment_failed_at"]) {
      if (t(k) !== null) expect(t(k)!).toBeLessThanOrEqual(r.now.getTime());
    }
    const want: Record<string, string[]> = {
      pending_payment: [], payment_failed: ["payment_failed_at"], placed: ["placed_at"], packed: ["placed_at", "packed_at"],
      shipped: ["placed_at", "packed_at", "shipped_at"], delivered: ["placed_at", "packed_at", "shipped_at", "delivered_at"], cancelled: ["placed_at", "cancelled_at"],
    };
    const set = ["placed_at", "packed_at", "shipped_at", "delivered_at", "cancelled_at", "payment_failed_at"].filter((k) => t(k) !== null);
    expect(set.sort()).toEqual([...want[r.status as string]!].sort());
  }
  const ages = rows.map((r) => (r.now.getTime() - r.created_at.getTime()) / 86_400_000);
  expect(Math.max(...ages)).toBeGreaterThan(30);
  expect(Math.min(...ages)).toBeLessThan(2);
});

it("totals add up, match the app's pricing, and use real products and sizes", async () => {
  const orders = await sql`select id, order_number, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code from orders`;
  const gifts = await sql`select count(*)::int as n from order_items where gift_box_label is not null`;
  expect(gifts[0]!.n).toBeGreaterThan(0);
  expect(orders.some((o) => o.discount_code)).toBe(true);
  for (const o of orders) {
    expect(Number(o.total_paise)).toBe(Number(o.subtotal_paise) - Number(o.discount_paise) + Number(o.delivery_paise));
    const items = await sql`select unit_price_paise, qty, gift_group, gift_box_price_paise from order_items where order_id = ${o.id}`;
    expect(items.length).toBeGreaterThan(0);
    // Plain lines are price x qty; a gift box line is one total carried on one row.
    const lineTotals = [
      ...items.filter((i) => i.gift_group === null).map((i) => Number(i.unit_price_paise) * Number(i.qty)),
      ...items.filter((i) => i.gift_box_price_paise !== null).map((i) => Number(i.gift_box_price_paise)),
    ];
    const code = discountCodes.find((d) => d.code === o.discount_code);
    const priced = priceCart({
      lineTotals,
      code: code ? { ...code, startsAt: null, endsAt: null, maxUses: null, usedCount: 0 } : null,
      freeDeliveryMinPaise: settings.free_delivery_min_paise as number,
      deliveryFeePaise: settings.delivery_fee_paise as number,
      now: new Date(),
    });
    expect(priced.codeProblem).toBeNull();
    expect([priced.subtotalPaise, priced.discountPaise, priced.deliveryPaise, priced.totalPaise]).toEqual(
      [o.subtotal_paise, o.discount_paise, o.delivery_paise, o.total_paise].map(Number),
    );
  }
  expect(await count("order_items")).toBe(sampleOrders.reduce((n, o) => n + o.items.length, 0));
});

it("changes no stock or discount counters", async () => {
  const [row] = await sql`select coalesce(sum(used_count), 0)::int as used from discount_codes`;
  expect(row!.used).toBe(0);
  const [stock] = await sql`select count(*)::int as n from product_sizes where stock = 0`;
  expect(stock!.n).toBe(1); // only the seeded sold-out size
});

it("adds nothing when the migration SQL runs again", async () => {
  const before = [await count("shoppers"), await count("addresses"), await count("orders"), await count("order_items")];
  // Drop only the DDL lines; the inserts are what must be idempotent.
  const inserts = readFileSync(FILE, "utf8").split("\n").filter((l) => !l.startsWith("alter table") && !l.startsWith("create unique index")).join("\n");
  await sql.unsafe(inserts);
  expect([await count("shoppers"), await count("addresses"), await count("orders"), await count("order_items")]).toEqual(before);
});

it("leaves a real shopper and order alone", async () => {
  const [shopper] = await sql`insert into shoppers (email, name, phone, password_hash) values ('real.person@example.org', 'Real Person', '9876543210', 'hash') returning id`;
  await sql`insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, status, payment_method,
    subtotal_paise, total_paise) values ('KL-123456', ${shopper!.id}, 'real.person@example.org', '9876543210', 'Real Person', '1 Road', 'Pune', 'Maharashtra', '411001', 'placed', 'upi', 100, 100)`;
  const snap = async () => JSON.stringify([
    await sql`select * from shoppers where email = 'real.person@example.org'`,
    await sql`select * from orders where order_number = 'KL-123456'`,
  ]);
  const before = await snap();
  const text = readFileSync(FILE, "utf8").split("\n").filter((l) => !l.startsWith("alter table") && !l.startsWith("create unique index")).join("\n");
  await sql.unsafe(text);
  expect(await snap()).toBe(before);
  expect((await sql`select seed_role from shoppers where id = ${shopper!.id}`)[0]!.seed_role).toBeNull();
});

it("does not attach sample orders to a real account that already uses a sample email", async () => {
  // Rebuild the schema up to migration 006, add a real shopper with a sample email, then apply 007.
  const dir = mkdtempSync(join(tmpdir(), "migrations-"));
  for (const f of readdirSync(join(process.cwd(), "db", "migrations")).filter((f) => f < "007")) {
    copyFileSync(join(process.cwd(), "db", "migrations", f), join(dir, f));
  }
  await sql.unsafe("drop schema public cascade; create schema public;");
  await migrate(sql, dir);
  await sql`insert into shoppers (email, name, phone, password_hash) values ('asha.demo@example.com', 'Real Asha', '9876543210', 'hash')`;
  await migrate(sql);
  const [real] = await sql`select id, seed_role, name from shoppers where email = 'asha.demo@example.com'`;
  expect(real!.seed_role).toBeNull();
  expect(real!.name).toBe("Real Asha");
  expect((await sql`select 1 from orders where shopper_id = ${real!.id}`).length).toBe(0);
  expect((await sql`select 1 from addresses where shopper_id = ${real!.id}`).length).toBe(0);
  // Everyone else still gets their orders.
  expect(await count("orders")).toBe(sampleOrders.filter((o) => o.shopperEmail !== "asha.demo@example.com").length);
});
