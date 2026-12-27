import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
  }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(f: T) => f }));
const holder = vi.hoisted(() => ({ sql: undefined as unknown }));
vi.mock("../src/server/db", () => ({ getSql: () => holder.sql }));

import { moveOrder } from "../src/app/admin/(panel)/orders/[number]/actions";
import { saveCode } from "../src/app/admin/(panel)/codes/actions";
import { createCode, listCodes, parseCodeForm, updateCode } from "../src/server/admin/codes";
import { changeOrderStatus, getOrder, listOrders } from "../src/server/admin/orders";
import { insertAdminSession } from "../src/server/admin/session";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { freshSchema, startTestDb, type TestDb } from "./db";
import { insertOrder } from "./orders-fixture";

let db: TestDb;
let sql: Sql;
let sizeId = "";
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  holder.sql = sql;
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
beforeEach(async () => {
  jar.clear();
  await applyCatalogSeed(sql);
  await sql`truncate admins, shoppers, orders, discount_codes restart identity cascade`;
  const [s] = await sql`select id from product_sizes order by id limit 1`;
  sizeId = String(s!.id);
  await sql`update product_sizes set stock = 10 where id = ${sizeId}`;
  await sql`insert into discount_codes (code, kind, value, used_count) values ('KAIRI10', 'percent', 10, 1)`;
});

const statusOf = async (n: string) => String((await sql`select status from orders where order_number = ${n}`)[0]!.status);
const form = (o: object) => Object.entries(o).reduce((f, [k, v]: [string, unknown]) => (f.set(k, String(v)), f), new FormData());

describe("status changes", () => {
  it("moves forward one step at a time and stamps each time", async () => {
    await insertOrder(sql, { number: "KL-000001", sizeId });
    for (const [from, to] of [["placed", "packed"], ["packed", "shipped"], ["shipped", "delivered"]]) {
      expect(await changeOrderStatus("KL-000001", from, to, sql)).toEqual({ ok: true });
    }
    const [o] = await sql`select status, packed_at, shipped_at, delivered_at from orders`;
    expect(o).toMatchObject({ status: "delivered" });
    expect(o!.packed_at && o!.shipped_at && o!.delivered_at).toBeTruthy();
  });

  it("rejects jumps, going back, and moving pending or failed orders", async () => {
    await insertOrder(sql, { number: "KL-000002", sizeId });
    await insertOrder(sql, { number: "KL-000003", sizeId, status: "pending_payment" });
    await insertOrder(sql, { number: "KL-000004", sizeId, status: "payment_failed" });
    expect(await changeOrderStatus("KL-000002", "placed", "shipped", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000002", "placed", "delivered", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000002", "packed", "placed", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000003", "pending_payment", "placed", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000004", "payment_failed", "packed", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000003", "pending_payment", "cancelled", sql)).toMatchObject({ ok: false });
    expect(await statusOf("KL-000002")).toBe("placed");
    expect(await statusOf("KL-000003")).toBe("pending_payment");
  });

  it("applies a move once when several admins click at the same moment", async () => {
    await insertOrder(sql, { number: "KL-000005", sizeId });
    const r = await Promise.all([1, 2, 3, 4].map(() => changeOrderStatus("KL-000005", "placed", "packed", sql)));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await statusOf("KL-000005")).toBe("packed");
  });

  it("admin cancel works while placed or packed, restores stock and code use, and stops at shipped", async () => {
    await insertOrder(sql, { number: "KL-000006", sizeId, qty: 3, code: "KAIRI10" });
    expect(await changeOrderStatus("KL-000006", "placed", "cancelled", sql)).toEqual({ ok: true });
    expect(Number((await sql`select stock from product_sizes where id = ${sizeId}`)[0]!.stock)).toBe(13);
    expect(Number((await sql`select used_count from discount_codes`)[0]!.used_count)).toBe(0);
    await insertOrder(sql, { number: "KL-000007", sizeId, status: "packed" });
    expect(await changeOrderStatus("KL-000007", "packed", "cancelled", sql)).toEqual({ ok: true });
    await insertOrder(sql, { number: "KL-000008", sizeId, status: "shipped" });
    expect(await changeOrderStatus("KL-000008", "shipped", "cancelled", sql)).toMatchObject({ ok: false });
    expect(await changeOrderStatus("KL-000006", "cancelled", "cancelled", sql)).toMatchObject({ ok: false });
  });
});

describe("reading orders", () => {
  it("filters, searches by number and phone, and shows items with a gift box", async () => {
    await insertOrder(sql, { number: "KL-000010", sizeId, phone: "+91 98765 43210", gift: true });
    await insertOrder(sql, { number: "KL-000011", sizeId, status: "packed" });
    expect((await listOrders({}, sql)).total).toBe(2);
    expect((await listOrders({ status: "packed" }, sql)).rows.map((r) => r.number)).toEqual(["KL-000011"]);
    expect((await listOrders({ q: "kl000010" }, sql)).total).toBe(1);
    expect((await listOrders({ q: "09876543210" }, sql)).rows[0]!.number).toBe("KL-000010");
    expect((await listOrders({ q: "zzz" }, sql)).total).toBe(0);
    const o = await getOrder("KL-000010", sql);
    expect(o?.items[0]).toMatchObject({ qty: 2, sizeLabel: "300 g", giftBoxLabel: "Gift box of 3" });
    expect(await getOrder("nope", sql)).toBeNull();
  });
});

describe("discount codes", () => {
  it("validates the form on the server", () => {
    const ok = parseCodeForm(form({ code: " summer-5 ", kind: "percent", value: "15", active: "on", maxUses: "50", endsAt: "2026-12-31" }));
    expect(ok).toMatchObject({ ok: true, value: { code: "SUMMER-5", kind: "percent", value: 15, maxUses: 50, active: true } });
    const flat = parseCodeForm(form({ code: "FLAT", kind: "flat", value: "99", minSubtotal: "500" }));
    expect(flat).toMatchObject({ ok: true, value: { value: 9900, minSubtotalPaise: 50000, active: false } });
    for (const bad of [
      { code: "a b", kind: "percent", value: "10" }, { code: "OK", kind: "percent", value: "0" }, { code: "OK", kind: "percent", value: "101" },
      { code: "OK", kind: "flat", value: "0" }, { code: "OK", kind: "flat", value: "-5" }, { code: "OK", kind: "flat", value: "99.50" }, { code: "OK", kind: "percent", value: "5", minSubtotal: "500.50" }, { code: "OK", kind: "x", value: "5" },
      { code: "OK", kind: "percent", value: "5", maxUses: "0" }, { code: "OK", kind: "percent", value: "5", minSubtotal: "abc" },
      { code: "OK", kind: "percent", value: "5", startsAt: "2026-12-10", endsAt: "2026-12-01" },
    ]) expect(parseCodeForm(form(bad)).ok).toBe(false);
  });

  it("creates, rejects duplicates, edits without touching used_count", async () => {
    const p = parseCodeForm(form({ code: "NEW5", kind: "percent", value: "5" }));
    if (!p.ok) throw new Error("bad");
    expect(await createCode(p.value, sql)).toEqual({ ok: true });
    expect(await createCode(p.value, sql)).toMatchObject({ ok: false });
    expect(await createCode({ ...p.value, code: "KAIRI10", value: 20 }, sql)).toMatchObject({ ok: false });
    const e = parseCodeForm(form({ code: "KAIRI10", kind: "flat", value: "50", used_count: "99", active: "on" }), "KAIRI10");
    if (!e.ok) throw new Error("bad");
    expect(await updateCode(e.value, sql)).toEqual({ ok: true });
    const row = (await listCodes(sql)).find((c) => c.code === "KAIRI10");
    expect(row).toMatchObject({ kind: "flat", value: 5000, usedCount: 1 });
  });
});

describe("only admins", () => {
  it("rejects a visitor from the order and code actions", async () => {
    await insertOrder(sql, { number: "KL-000020", sizeId });
    await expect(moveOrder({}, form({ number: "KL-000020", from: "placed", to: "packed" }))).rejects.toThrow("REDIRECT:/admin/login");
    await expect(saveCode({}, form({ code: "X1", kind: "percent", value: "5" }))).rejects.toThrow("REDIRECT:/admin/login");
    expect(await statusOf("KL-000020")).toBe("placed");
    expect(await listCodes(sql)).toHaveLength(1);
  });

  it("lets a logged-in admin through", async () => {
    const [a] = await sql`insert into admins (email, name, role, password_hash) values ('a@example.com', 'A', 'admin', 'h') returning id`;
    jar.set("kl_admin", await insertAdminSession(String(a!.id), sql));
    await insertOrder(sql, { number: "KL-000021", sizeId });
    expect(await moveOrder({}, form({ number: "KL-000021", from: "placed", to: "packed" }))).toEqual({ done: "Order updated." });
    await expect(saveCode({}, form({ code: "X1", kind: "percent", value: "5" }))).rejects.toThrow("REDIRECT:/admin/codes");
  });
});
