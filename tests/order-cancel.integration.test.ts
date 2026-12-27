import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createShopper } from "../src/server/auth/shoppers";
import { cancelOrder } from "../src/server/orders/cancel";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { freshSchema, startTestDb, type TestDb } from "./db";
import { insertOrder } from "./orders-fixture";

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
let sizeId = "";
const stock = async () => Number((await sql`select stock from product_sizes where id = ${sizeId}`)[0]!.stock);
const used = async () => Number((await sql`select used_count from discount_codes where code = 'KAIRI10'`)[0]!.used_count);
const status = async (n: string) => (await sql`select status, cancelled_at from orders where order_number = ${n}`)[0]!;

beforeEach(async () => {
  await applyCatalogSeed(sql);
  await sql`truncate shoppers, orders, discount_codes restart identity cascade`;
  me = await createShopper({ email: "meera@example.com", name: "Meera", passwordHash: "h" }, sql);
  other = await createShopper({ email: "dev@example.com", name: "Dev", passwordHash: "h" }, sql);
  const [s] = await sql`select id from product_sizes order by id limit 1`;
  sizeId = String(s!.id);
  await sql`update product_sizes set stock = 10 where id = ${sizeId}`;
  await sql`insert into discount_codes (code, kind, value, used_count) values ('KAIRI10', 'percent', 10, 1)`;
});

it("cancel puts the stock back and gives the code its use back", async () => {
  await insertOrder(sql, { number: "KL-000010", shopperId: me, sizeId, qty: 3, code: "KAIRI10" });
  expect(await cancelOrder("KL-000010", { shopperId: me }, sql)).toEqual({ ok: true });
  expect(await stock()).toBe(13);
  expect(await used()).toBe(0);
  expect(await status("KL-000010")).toMatchObject({ status: "cancelled" });
  expect((await status("KL-000010")).cancelled_at).not.toBeNull();
});

it("two cancels at the same moment restore stock once only", async () => {
  await insertOrder(sql, { number: "KL-000011", shopperId: me, sizeId, qty: 3, code: "KAIRI10" });
  const results = await Promise.all([1, 2, 3, 4].map(() => cancelOrder("KL-000011", { shopperId: me }, sql)));
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.filter((r) => !r.ok).every((r) => !r.ok && r.reason === "already_cancelled")).toBe(true);
  expect(await stock()).toBe(13);
  expect(await used()).toBe(0);
});

it("the code count never goes below zero", async () => {
  await sql`update discount_codes set used_count = 0`;
  await insertOrder(sql, { number: "KL-000012", shopperId: me, sizeId, code: "KAIRI10" });
  expect(await cancelOrder("KL-000012", "visitor", sql)).toEqual({ ok: true });
  expect(await used()).toBe(0);
});

it("cancel is refused once packed, shipped or delivered, and changes nothing", async () => {
  for (const [i, st] of (["packed", "shipped", "delivered"] as const).entries()) {
    const n = `KL-00002${i}`;
    await insertOrder(sql, { number: n, shopperId: me, sizeId, status: st, code: "KAIRI10" });
    expect(await cancelOrder(n, { shopperId: me }, sql)).toEqual({ ok: false, reason: "packed" });
    expect((await status(n)).status).toBe(st);
  }
  expect(await stock()).toBe(10);
  expect(await used()).toBe(1);
});

it("refuses payment_failed orders and other people's orders", async () => {
  await insertOrder(sql, { number: "KL-000030", shopperId: me, sizeId, status: "payment_failed" });
  expect(await cancelOrder("KL-000030", { shopperId: me }, sql)).toEqual({ ok: false, reason: "not_cancellable" });
  await insertOrder(sql, { number: "KL-000031", shopperId: me, sizeId });
  expect(await cancelOrder("KL-000031", { shopperId: other }, sql)).toEqual({ ok: false, reason: "not_found" });
  expect(await cancelOrder("nope", "visitor", sql)).toEqual({ ok: false, reason: "not_found" });
  expect((await status("KL-000031")).status).toBe("placed");
  expect(await stock()).toBe(10);
});
