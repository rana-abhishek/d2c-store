import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
  }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(f: T) => f }));
const holder = vi.hoisted(() => ({ sql: undefined as unknown }));
vi.mock("../src/server/db", () => ({ getSql: () => holder.sql }));

import { viewDemoAdmin } from "../src/app/admin/login/actions";
import * as categories from "../src/app/admin/(panel)/categories/actions";
import * as codes from "../src/app/admin/(panel)/codes/actions";
import * as orderActions from "../src/app/admin/(panel)/orders/[number]/actions";
import * as products from "../src/app/admin/(panel)/products/actions";
import { requireOwner, VIEW_ONLY } from "../src/server/admin/guard";
import { getOrder, listOrders } from "../src/server/admin/orders";
import { getOverview } from "../src/server/admin/overview";
import { listTeam, removeMember, resetPassword } from "../src/server/admin/team";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  holder.sql = sql;
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

const snapshot = async () =>
  JSON.stringify(
    await Promise.all(
      ["products", "product_sizes", "categories", "discount_codes", "orders"].map((t) => sql`select * from ${sql(t)} order by id`),
    ),
  );

it("signs in the viewer, refuses every write and every owner page", async () => {
  await expect(viewDemoAdmin()).rejects.toThrow("REDIRECT:/admin");
  const before = await snapshot();
  const [p] = await sql`select id from products order by id limit 1`;
  const [c] = await sql`select id from categories order by id limit 1`;
  const [o] = await sql`select order_number from orders where status = 'placed' limit 1`;
  const [d] = await sql`select code from discount_codes limit 1`;
  const form = (v: Record<string, string>) => Object.entries(v).reduce((f, [k, x]) => (f.set(k, x), f), new FormData());
  const results = [
    await products.saveProductAction(null, {}, new FormData()),
    await products.productStatusAction(String(p!.id), "hidden"),
    await products.deleteProductAction(String(p!.id)),
    await categories.saveCategoryAction(null, {}, form({ name: "Defaced" })),
    await categories.categoryStatusAction(String(c!.id), "hidden"),
    await categories.moveCategoryAction(String(c!.id), "down"),
    await codes.saveCode({}, form({ code: "FREE", kind: "percent", value: "100" })),
    await orderActions.moveOrder({}, form({ number: o!.order_number, from: "placed", to: "packed" })),
  ];
  for (const r of results) expect(r).toEqual({ error: VIEW_ONLY });
  await codes.toggleCode(form({ code: d!.code, active: "false" }));
  await expect(requireOwner()).rejects.toThrow("NOT_FOUND");
  expect(await snapshot()).toBe(before);
});

it("hides real shoppers' orders from the viewer and the viewer from the team", async () => {
  const [o] = await sql`select order_number from orders limit 1`;
  await sql`update orders set shopper_id = null where order_number = ${o!.order_number}`;
  expect(await getOrder(o!.order_number, sql, true)).toBeNull();
  expect(await getOrder(o!.order_number, sql)).not.toBeNull();
  const [all, seeded] = [await listOrders({}, sql), await listOrders({ seededOnly: true }, sql)];
  expect(seeded.total).toBe(all.total - 1);
  const sum = async (s: boolean) => Object.values((await getOverview(sql, s)).byStatus).reduce((a, b) => a + b, 0);
  expect(await sum(true)).toBeLessThan(await sum(false));

  const [v] = await sql`select id from admins where role = 'viewer'`;
  expect(await listTeam(sql)).toEqual([]);
  expect((await resetPassword(sql, String(v!.id), "a long new password")).ok).toBe(false);
  expect((await removeMember(sql, String(v!.id))).ok).toBe(false);
});
