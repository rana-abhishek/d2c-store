import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
    delete: (n: string) => void jar.delete(n),
  }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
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

import { changePassword, deleteAccount } from "../src/app/account/actions";
import { sampleAndAdd } from "../src/app/cart/actions";
import { trySampleShopper } from "../src/app/login/actions";
import { requireAdmin } from "../src/server/admin/guard";
import { checkLogin } from "../src/server/auth/credentials";
import { findSampleShopperId, isSeededShopper } from "../src/server/auth/sample-shopper";
import { getShopper, SESSION_COOKIE } from "../src/server/auth/session";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  holder.sql = sql;
  await applyCatalogSeed(sql);
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
beforeEach(async () => {
  jar.clear();
  await sql`truncate rate_limits, shopper_sessions`;
});

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
async function sizeId() {
  const [s] = await sql`select s.id from product_sizes s join products p on p.id = s.product_id where s.active and p.status = 'published' order by s.id limit 1`;
  await sql`update product_sizes set stock = 50 where id = ${s!.id}`;
  return String(s!.id);
}
async function fixtureId() {
  const [r] = await sql`select id from shoppers where seed_role = 'fixture' limit 1`;
  return String(r!.id);
}
async function signInAs(id: string) {
  const { insertSession } = await import("../src/server/auth/session");
  jar.set(SESSION_COOKIE, await insertSession(id, sql));
}

describe("try as sample shopper", () => {
  it("starts a session for the sample_shopper row and redirects to next", async () => {
    const id = await findSampleShopperId(sql);
    expect(id).toBeTruthy();
    await expect(trySampleShopper({}, form({ next: "/checkout" }))).rejects.toThrow("REDIRECT:/checkout");
    expect((await getShopper())?.id).toBe(id);
  });

  it("from the panel it also adds the item to the sample shopper's cart", async () => {
    const id = (await findSampleShopperId(sql))!;
    const res = await sampleAndAdd({ status: "idle" }, form({ sizeId: await sizeId(), qty: "2" }));
    expect(res.status).toBe("added");
    const [row] = await sql`select coalesce(sum(qty), 0)::int as n from cart_lines where shopper_id = ${id}`;
    expect(row?.n).toBe(2);
  });

  it("shows a plain error when no sample shopper exists", async () => {
    const id = (await findSampleShopperId(sql))!;
    await sql`update shoppers set seed_role = null where id = ${id}`;
    try {
      const res = await sampleAndAdd({ status: "idle" }, form({ sizeId: await sizeId(), qty: "1" }));
      expect(res.status).toBe("login");
      expect(res.form?.error).toMatch(/not available/);
      expect(jar.has(SESSION_COOKIE)).toBe(false);
    } finally {
      await sql`update shoppers set seed_role = 'sample_shopper' where id = ${id}`;
    }
  });

  it("is rate limited by IP", async () => {
    for (let i = 0; i < 20; i++) expect((await sampleAndAdd({ status: "idle" }, form({ sizeId: await sizeId(), qty: "1" }))).status).toBe("added");
    const res = await sampleAndAdd({ status: "idle" }, form({ sizeId: await sizeId(), qty: "1" }));
    expect(res.status).toBe("login");
    expect(res.form?.error).toMatch(/Too many/);
  });

  it("is a shopper only: the admin guard rejects its session", async () => {
    await signInAs((await findSampleShopperId(sql))!);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("seeded shoppers are protected on the server", () => {
  it("knows which shoppers are seeded", async () => {
    expect(await isSeededShopper((await findSampleShopperId(sql))!, sql)).toBe(true);
    expect(await isSeededShopper(await fixtureId(), sql)).toBe(true);
    const [r] = await sql`insert into shoppers (email, name, password_hash) values ('real@example.com', 'Real', 'x') returning id`;
    expect(await isSeededShopper(String(r!.id), sql)).toBe(false);
    await sql`delete from shoppers where email = 'real@example.com'`;
  });

  it.each([
    ["sample shopper", async () => (await findSampleShopperId(sql))!],
    ["fixture shopper", () => fixtureId()],
  ])("refuses deleteAccount and changePassword for the %s and leaves the row alone", async (_n, get) => {
    const id = await get();
    const before = await sql`select * from shoppers where id = ${id}`;
    await signInAs(id);
    expect((await deleteAccount({}, form({ password: "whatever-password" }))).error).toBeTruthy();
    expect((await changePassword({}, form({ current: "", next: "a-brand-new-password" }))).error).toBeTruthy();
    expect(await sql`select * from shoppers where id = ${id}`).toEqual(before);
  });

  it("email and password login fails for a seeded shopper", async () => {
    const [s] = await sql`select email from shoppers where seed_role = 'sample_shopper'`;
    for (const password of ["", "wrong-password-here", "null"]) {
      const res = await checkLogin(form({ email: s!.email, password }));
      expect(res.ok).toBe(false);
    }
  });
});
