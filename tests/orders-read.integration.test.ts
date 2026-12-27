import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createShopper } from "../src/server/auth/shoppers";
import { findOrder, getOrderByNumber, getShopperOrder, listOrders } from "../src/server/orders/read";
import { rateLimit } from "../src/server/auth/rate-limit";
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
beforeEach(async () => {
  await applyCatalogSeed(sql);
  await sql`truncate shoppers, orders, rate_limits restart identity cascade`;
  me = await createShopper({ email: "meera@example.com", name: "Meera", passwordHash: "h" }, sql);
  other = await createShopper({ email: "dev@example.com", name: "Dev", passwordHash: "h" }, sql);
  const [s] = await sql`select id from product_sizes order by id limit 1`;
  sizeId = String(s!.id);
});

it("lists only my orders, newest first, without orders still waiting for payment", async () => {
  await insertOrder(sql, { number: "KL-000001", shopperId: me, sizeId });
  await insertOrder(sql, { number: "KL-000002", shopperId: me, sizeId, status: "payment_failed" });
  await insertOrder(sql, { number: "KL-000003", shopperId: me, sizeId, status: "pending_payment" });
  await insertOrder(sql, { number: "KL-000004", shopperId: other, sizeId });
  const list = await listOrders(me, 50, sql);
  expect(list.map((o) => o.orderNumber)).toEqual(["KL-000002", "KL-000001"]);
  expect(list[0]).toMatchObject({ status: "payment_failed", totalPaise: 41000 });
});

it("a shopper cannot read another shopper's order", async () => {
  await insertOrder(sql, { number: "KL-000004", shopperId: other, sizeId });
  expect(await getShopperOrder(me, "KL-000004", sql)).toBeNull();
  expect(await getShopperOrder(other, "KL-000004", sql)).toMatchObject({ orderNumber: "KL-000004" });
  expect(await getShopperOrder(other, "000004", sql)).not.toBeNull();
});

it("reads totals as stored and groups gift box jars", async () => {
  await insertOrder(sql, { number: "KL-000005", shopperId: me, sizeId, gift: true });
  const o = (await getOrderByNumber("KL-000005", sql))!;
  expect(o).toMatchObject({ subtotalPaise: 40000, discountPaise: 5000, deliveryPaise: 6000, totalPaise: 41000, lines: [] });
  expect(o.boxes).toEqual([{ group: 1, label: "Gift box of 3", pricePaise: 90000, jars: [expect.objectContaining({ productName: "Raw Mango Pickle", qty: 2 })] }]);
});

it("find an order matches only with the right phone (last 10 digits)", async () => {
  await insertOrder(sql, { number: "KL-000006", sizeId, phone: "+91 90000 00001" });
  expect(await findOrder("kl-000006", "9000000001", sql)).toBe("KL-000006");
  expect(await findOrder("000006", "090000-00001", sql)).toBe("KL-000006");
  expect(await findOrder("KL-000006", "9000000002", sql)).toBeNull();
  expect(await findOrder("KL-000006", "00001", sql)).toBeNull();
  expect(await findOrder("KL-999999", "9000000001", sql)).toBeNull();
  expect(await findOrder("bad", "9000000001", sql)).toBeNull();
});

it("the rate limit stops the sixth try in a window", async () => {
  const results = [];
  for (let i = 0; i < 6; i++) results.push((await rateLimit("find-order:no:KL-000006", 5, 900, sql)).ok);
  expect(results).toEqual([true, true, true, true, true, false]);
  expect((await rateLimit("find-order:no:KL-000007", 5, 900, sql)).ok).toBe(true);
});
