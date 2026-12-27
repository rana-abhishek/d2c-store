import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// The guards read the cookie jar and redirect; stand both in so they can run against a real database.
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
// `cache` from react is not available outside a request; make it a pass-through.
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(f: T) => f }));
const holder = vi.hoisted(() => ({ sql: undefined as unknown }));
vi.mock("../src/server/db", () => ({ getSql: () => holder.sql }));

import { getOverview } from "../src/server/admin/overview";
import { requireAdmin, requireOwner } from "../src/server/admin/guard";
import { authenticateAdmin, SLOW_DOWN, WRONG } from "../src/server/admin/login";
import { EmailTakenError, insertOwner, OwnerExistsError } from "../src/server/admin/owner";
import { ADMIN_COOKIE, findAdminByToken, insertAdminSession } from "../src/server/admin/session";
import { hashPassword } from "../src/server/auth/password";
import { hashToken, insertSession } from "../src/server/auth/session";
import { SESSION_COOKIE } from "../src/server/auth/session";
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
beforeEach(async () => {
  jar.clear();
  await sql`truncate admins, shoppers, rate_limits, orders restart identity cascade`;
});

const PASSWORD = "correct horse battery";
async function makeAdmin(email: string, role: "owner" | "admin" = "admin", active = true) {
  const [row] = await sql`
    insert into admins (email, name, role, password_hash, active)
    values (${email}, 'Asha', ${role}, ${await hashPassword(PASSWORD)}, ${active}) returning id`;
  return String(row?.id);
}

describe("login", () => {
  it("accepts the right email and password, ignoring case and spaces in the email", async () => {
    const id = await makeAdmin("asha@example.com");
    const r = await authenticateAdmin("  Asha@Example.com ", PASSWORD, "1.1.1.1", sql);
    expect(r).toEqual({ ok: true, adminId: id });
  });

  it("gives the same message for a wrong password, an unknown email and a deactivated admin", async () => {
    await makeAdmin("asha@example.com");
    await makeAdmin("gone@example.com", "admin", false);
    const wrongPw = await authenticateAdmin("asha@example.com", "nope nope nope", "2.2.2.2", sql);
    const unknown = await authenticateAdmin("nobody@example.com", PASSWORD, "2.2.2.2", sql);
    const inactive = await authenticateAdmin("gone@example.com", PASSWORD, "2.2.2.2", sql);
    for (const r of [wrongPw, unknown, inactive]) expect(r).toMatchObject({ ok: false, error: WRONG });
  });

  it("rate limits per IP and per email, even for the right password", async () => {
    await makeAdmin("asha@example.com");
    for (let i = 0; i < 8; i++) await authenticateAdmin("asha@example.com", "bad bad bad bad", `9.9.9.${i}`, sql);
    // A fresh IP is still blocked because the email is over its limit.
    expect(await authenticateAdmin("asha@example.com", PASSWORD, "8.8.8.8", sql)).toMatchObject({ ok: false, error: SLOW_DOWN });
    // And one IP is blocked across emails.
    for (let i = 0; i < 8; i++) await authenticateAdmin(`x${i}@example.com`, "bad bad bad bad", "7.7.7.7", sql);
    expect(await authenticateAdmin("y@example.com", "bad bad bad bad", "7.7.7.7", sql)).toMatchObject({ error: SLOW_DOWN });
  });
});

describe("sessions", () => {
  it("stores only the hash of the token", async () => {
    const id = await makeAdmin("asha@example.com");
    const token = await insertAdminSession(id, sql);
    const [row] = await sql`select token_hash from admin_sessions`;
    expect(row?.token_hash).toBe(hashToken(token));
    expect((await findAdminByToken(token, sql))?.email).toBe("asha@example.com");
  });

  it("locks out a deactivated admin, a deleted admin and an expired session at once", async () => {
    const id = await makeAdmin("asha@example.com");
    const token = await insertAdminSession(id, sql);
    await sql`update admins set active = false where id = ${id}`;
    expect(await findAdminByToken(token, sql)).toBeNull();
    await sql`update admins set active = true where id = ${id}`;
    expect(await findAdminByToken(token, sql)).not.toBeNull();
    await sql`update admin_sessions set expires_at = now() - interval '1 second'`;
    expect(await findAdminByToken(token, sql)).toBeNull();
    const second = await insertAdminSession(id, sql);
    await sql`delete from admins where id = ${id}`;
    expect(await findAdminByToken(second, sql)).toBeNull();
  });
});

describe("guards", () => {
  it("sends a visitor with no cookie to the login page", async () => {
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
    await expect(requireOwner()).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("does not let a shopper session open the admin", async () => {
    const [s] = await sql`insert into shoppers (email, name, phone, password_hash) values ('m@example.com', 'M', '9876543210', 'h') returning id`;
    const shopperToken = await insertSession(String(s?.id), sql);
    jar.set(SESSION_COOKIE, shopperToken);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
    // Even if the shopper token is copied into the admin cookie, it is not in admin_sessions.
    jar.set(ADMIN_COOKIE, shopperToken);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("lets an admin pass requireAdmin but not requireOwner", async () => {
    jar.set(ADMIN_COOKIE, await insertAdminSession(await makeAdmin("kabir@example.com", "admin"), sql));
    expect((await requireAdmin()).role).toBe("admin");
    await expect(requireOwner()).rejects.toThrow("NOT_FOUND");
  });

  it("lets an owner pass both, and rejects them once deactivated", async () => {
    const id = await makeAdmin("asha@example.com", "owner");
    jar.set(ADMIN_COOKIE, await insertAdminSession(id, sql));
    expect((await requireOwner()).role).toBe("owner");
    await sql`update admins set active = false where id = ${id}`;
    await expect(requireOwner()).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("first owner", () => {
  it("creates an owner, then refuses a second one unless forced", async () => {
    const hash = await hashPassword(PASSWORD);
    await insertOwner(sql, { email: "asha@example.com", name: "Asha", passwordHash: hash });
    await expect(insertOwner(sql, { email: "b@example.com", name: "B", passwordHash: hash })).rejects.toBeInstanceOf(OwnerExistsError);
    await insertOwner(sql, { email: "b@example.com", name: "B", passwordHash: hash, forceAdd: true });
    const [cnt] = await sql`select count(*)::int as n from admins where role = 'owner'`;
    expect(cnt?.n).toBe(2);
    await expect(insertOwner(sql, { email: "b@example.com", name: "B", passwordHash: hash, forceAdd: true })).rejects.toBeInstanceOf(EmailTakenError);
  });
});

describe("overview", () => {
  it("counts only placed-or-later orders as sales and lists low stock", async () => {
    const [c] = await sql`insert into categories (slug, name) values ('p', 'Pickles') returning id`;
    const [p] = await sql`insert into products (slug, category_id, name, status) values ('m', ${c?.id}, 'Mango', 'published') returning id`;
    await sql`insert into product_sizes (product_id, label, grams, price_paise, stock) values (${p?.id}, '300 g', 300, 32000, 3), (${p?.id}, '1 kg', 1000, 90000, 50)`;
    const order = (n: string, status: string, total: number) => sql`
      insert into orders (order_number, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, status, payment_method,
        subtotal_paise, total_paise, placed_at)
      values (${n}, 'a@example.com', '9876543210', 'A', '1 Road', 'Pune', 'MH', '411001', ${status}, 'upi', ${total}, ${total}, now())`;
    await order("KL-000001", "placed", 10000);
    await order("KL-000002", "delivered", 20000);
    await order("KL-000003", "cancelled", 40000);
    const o = await getOverview(sql);
    expect(o.weekPaise).toBe(30000);
    expect(o.weekOrders).toBe(2);
    expect(o.byStatus.placed).toBe(1);
    expect(o.byStatus.cancelled).toBe(1);
    expect(o.toPack.map((r) => r.number)).toEqual(["KL-000001"]);
    expect(o.lowStock.filter((r) => r.product === "Mango")).toEqual([{ product: "Mango", size: "300 g", stock: 3 }]);
  });
});
