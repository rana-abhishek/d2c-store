import type { Sql } from "postgres";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
    delete: (n: string | { name: string }) => void jar.delete(typeof n === "string" ? n : n.name),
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

import { deleteAccount } from "../src/app/account/actions";
import { GET as callback } from "../src/app/auth/google/callback/route";
import { GET as startGet } from "../src/app/auth/google/start/route";
import { requireAdmin } from "../src/server/admin/guard";
import { checkLogin } from "../src/server/auth/credentials";
import { GOOGLE_COOKIE, googleEnabled, newFlow, openCookie, sealCookie } from "../src/server/auth/google";
import { hashPassword } from "../src/server/auth/password";
import { findSampleShopperId } from "../src/server/auth/sample-shopper";
import { getShopper, insertSession, SESSION_COOKIE } from "../src/server/auth/session";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { freshSchema, startTestDb, type TestDb } from "./db";
import { insertOrder } from "./orders-fixture";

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
  vi.stubEnv("SUPABASE_URL", "https://example-project.supabase.co");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
  await sql`truncate rate_limits, shopper_sessions, cart_lines`;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const ORIGIN = "https://preview.example.test";
type G = { email: string; verified?: boolean; confirmed?: boolean; provider?: string; name?: string };
/** Fakes Supabase: the token endpoint returns this user, logout is recorded. */
function fakeSupabase(g: G) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    calls.push(String(url));
    if (String(url).includes("/token")) {
      return Response.json({
        access_token: "supabase-token",
        user: {
          email: g.email,
          email_confirmed_at: g.confirmed === false ? null : "2026-01-01T00:00:00Z",
          identities: [{ provider: g.provider ?? "google", identity_data: { email_verified: g.verified !== false } }],
          user_metadata: { full_name: g.name ?? "Asha Rao" },
        },
      });
    }
    return new Response("{}");
  });
  return calls;
}
async function sizeId() {
  const [s] = await sql`select s.id from product_sizes s join products p on p.id = s.product_id where s.active and p.status = 'published' order by s.id limit 1`;
  await sql`update product_sizes set stock = 50 where id = ${s!.id}`;
  return String(s!.id);
}
function begin(next = "/account", add: { sizeId: string; qty: number } | null = null) {
  jar.set(GOOGLE_COOKIE, sealCookie(newFlow(next, add).cookie));
}
const call = (code: string | null = "abc") => callback(new NextRequest(`${ORIGIN}/auth/google/callback${code ? `?code=${code}` : ""}`));
const location = (r: Response) => new URL(r.headers.get("location")!).pathname + new URL(r.headers.get("location")!).search;
const sessions = async () => Number((await sql`select count(*) from shopper_sessions`)[0]!.count);

describe("Google sign-in callback", () => {
  it("links a password shopper by verified email: same id, no password, old sessions gone, data kept", async () => {
    const hash = await hashPassword("old password 1234");
    const [s] = await sql`insert into shoppers (email, name, password_hash) values ('asha@example.com', 'Asha', ${hash}) returning id`;
    const id = String(s!.id);
    const size = await sizeId();
    await sql`insert into cart_lines (shopper_id, size_id, qty) values (${id}, ${size}, 2)`;
    await insertOrder(sql, { number: "KL-G-1", shopperId: id, sizeId: size });
    await insertSession(id, sql);
    await insertSession(id, sql);
    fakeSupabase({ email: "Asha@Example.com" });
    begin("/account");
    const res = await call();
    expect(location(res)).toBe("/account");
    expect((await getShopper())?.id).toBe(id);
    expect(await sessions()).toBe(1); // only the new one
    const [row] = await sql`select password_hash from shoppers where id = ${id}`;
    expect(row!.password_hash).toBeNull();
    expect((await sql`select 1 from cart_lines where shopper_id = ${id}`).length).toBe(1);
    expect((await sql`select 1 from orders where shopper_id = ${id}`).length).toBe(1);
    const old = new FormData();
    old.set("email", "asha@example.com");
    old.set("password", "old password 1234");
    expect((await checkLogin(old)).ok).toBe(false);
  });

  it("creates a new shopper with no password, and revokes the Supabase session", async () => {
    const calls = fakeSupabase({ email: "new@example.com", name: "Nia" });
    begin();
    await call();
    const [row] = await sql`select name, password_hash from shoppers where email = 'new@example.com'`;
    expect(row).toMatchObject({ name: "Nia", password_hash: null });
    expect(calls.some((u) => u.includes("/logout"))).toBe(true);
    expect((await getShopper())?.name).toBe("Nia");
  });

  it("falls back to the part before @ when Google gives no usable name", async () => {
    fakeSupabase({ email: "sam.k@example.com", name: " " });
    begin();
    await call();
    expect((await sql`select name from shoppers where email = 'sam.k@example.com'`)[0]!.name).toBe("sam.k");
  });

  it.each([
    ["email not confirmed", { email: "u@example.com", confirmed: false }],
    ["Google says email unverified", { email: "u@example.com", verified: false }],
    ["not a Google identity", { email: "u@example.com", provider: "email" }],
  ])("rejects: %s", async (_n, g) => {
    fakeSupabase(g);
    begin();
    const res = await call();
    expect(location(res)).toBe("/login?error=google");
    expect(jar.has(SESSION_COOKIE)).toBe(false);
    expect((await sql`select 1 from shoppers where email = 'u@example.com'`).length).toBe(0);
  });

  it("refuses the sample shopper and fixture shoppers and leaves rows and sessions unchanged", async () => {
    const sampleId = (await findSampleShopperId(sql))!;
    await insertSession(sampleId, sql);
    const [fixture] = await sql`select id, email from shoppers where seed_role = 'fixture' limit 1`;
    const [sample] = await sql`select email from shoppers where id = ${sampleId}`;
    for (const email of [sample!.email as string, fixture!.email as string]) {
      const before = await sql`select * from shoppers where lower(email) = ${email.toLowerCase()}`;
      const sessionsBefore = await sql`select * from shopper_sessions order by id`;
      fakeSupabase({ email });
      begin();
      const res = await call();
      expect(location(res)).toBe("/login?error=google");
      expect(jar.has(SESSION_COOKIE)).toBe(false);
      expect(await sql`select * from shoppers where lower(email) = ${email.toLowerCase()}`).toEqual(before);
      expect(await sql`select * from shopper_sessions order by id`).toEqual(sessionsBefore);
    }
  });

  it("an admin's email gives a shopper session only; the admin guard still rejects it", async () => {
    await sql`insert into admins (email, name, role, password_hash) values ('boss@example.com', 'Boss', 'owner', 'h')`;
    const adminBefore = await sql`select * from admins`;
    fakeSupabase({ email: "boss@example.com" });
    begin();
    await call();
    expect((await getShopper())?.email).toBe("boss@example.com");
    expect((await sql`select count(*) from admin_sessions`)[0]!.count).toBe("0");
    expect(await sql`select * from admins`).toEqual(adminBefore);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("starts no session without the cookie, with a tampered or expired cookie, or without a code", async () => {
    fakeSupabase({ email: "x@example.com" });
    expect(location(await call())).toBe("/login?error=google");
    jar.set(GOOGLE_COOKIE, sealCookie(newFlow("/account", null).cookie).replace(/.$/, (c) => (c === "A" ? "B" : "A")));
    expect(location(await call())).toBe("/login?error=google");
    jar.set(GOOGLE_COOKIE, sealCookie(newFlow("/account", null, Date.now() - 11 * 60 * 1000).cookie));
    expect(location(await call())).toBe("/login?error=google");
    begin();
    expect(location(await call(null))).toBe("/login?error=google");
    expect(jar.has(SESSION_COOKIE)).toBe(false);
    expect(jar.has(GOOGLE_COOKIE)).toBe(false); // always deleted
  });

  it("a failed token exchange starts no session", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 400 }));
    begin();
    expect(location(await call())).toBe("/login?error=google");
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("applies the pending add to cart and flags the redirect", async () => {
    const size = await sizeId();
    fakeSupabase({ email: "buyer@example.com" });
    begin("/shop/pickles/raw-mango?size=1", { sizeId: size, qty: 3 });
    const res = await call();
    expect(location(res)).toBe("/shop/pickles/raw-mango?size=1&added=1");
    const shopper = await getShopper();
    const [n] = await sql`select coalesce(sum(qty), 0)::int as n from cart_lines where shopper_id = ${shopper!.id}`;
    expect(n!.n).toBe(3);
  });

  it("never trusts an unsafe next", async () => {
    fakeSupabase({ email: "n@example.com" });
    jar.set(GOOGLE_COOKIE, sealCookie({ ...newFlow("/account", null).cookie, next: "//evil.example" }));
    expect(location(await call())).toBe("/account");
  });
});

describe("Google start route and switch", () => {
  it("redirects to Supabase with a PKCE challenge and sets a signed cookie for 10 minutes", async () => {
    const res = await startGet(new NextRequest(`${ORIGIN}/auth/google/start?next=/cart`));
    const to = new URL(res.headers.get("location")!);
    expect(to.origin + to.pathname).toBe("https://example-project.supabase.co/auth/v1/authorize");
    expect(to.searchParams.get("provider")).toBe("google");
    expect(to.searchParams.get("redirect_to")).toBe(`${ORIGIN}/auth/google/callback`);
    expect(to.searchParams.get("code_challenge_method")).toBe("s256");
    const flow = openCookie(jar.get(GOOGLE_COOKIE));
    expect(flow?.next).toBe("/cart");
    expect(flow!.exp - Date.now()).toBeLessThanOrEqual(10 * 60 * 1000);
  });

  it("is off without the env: googleEnabled is false and the routes answer 404", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect(googleEnabled()).toBe(false);
    expect((await startGet(new NextRequest(`${ORIGIN}/auth/google/start`))).status).toBe(404);
    expect((await call()).status).toBe(404);
  });
});

describe("Google-only shoppers", () => {
  async function googleOnly() {
    const [s] = await sql`insert into shoppers (email, name, password_hash) values ('go@example.com', 'Go', null) returning id`;
    jar.set(SESSION_COOKIE, await insertSession(String(s!.id), sql));
    return String(s!.id);
  }
  it("can delete the account by typing DELETE; wrong text is rejected", async () => {
    const id = await googleOnly();
    expect((await deleteAccount({}, new FormData())).fieldErrors?.confirm).toBeTruthy();
    const wrong = new FormData();
    wrong.set("confirm", "delete me");
    expect((await deleteAccount({}, wrong)).fieldErrors?.confirm).toBeTruthy();
    expect((await sql`select 1 from shoppers where id = ${id}`).length).toBe(1);
    const ok = new FormData();
    ok.set("confirm", "DELETE");
    await expect(deleteAccount({}, ok)).rejects.toThrow("REDIRECT:/");
    expect((await sql`select 1 from shoppers where id = ${id}`).length).toBe(0);
  });

  it("password login fails for a shopper with no password", async () => {
    await sql`insert into shoppers (email, name, password_hash) values ('np@example.com', 'NP', null)`;
    const f = new FormData();
    f.set("email", "np@example.com");
    f.set("password", "anything at all");
    expect((await checkLogin(f)).ok).toBe(false);
  });
});
