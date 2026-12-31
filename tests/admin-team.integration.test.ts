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

import { restoreStore, saveSettings } from "../src/app/admin/(panel)/settings/actions";
import { addTeamMember, changeTeamRole, removeTeamMember, resetTeamPassword } from "../src/app/admin/(panel)/team/actions";
import { ADMIN_COOKIE, findAdminByToken, insertAdminSession } from "../src/server/admin/session";
import { parseSettingsForm, readSettingsValues, rupeesToPaise } from "../src/server/admin/settings-write";
import { sampleOrders, sampleShoppers } from "../src/server/seed/sample";
import { restoreOriginalStore } from "../src/server/admin/restore";
import { addMember, changeRole, LAST_OWNER, removeMember, resetPassword } from "../src/server/admin/team";
import { hashPassword, verifyPassword } from "../src/server/auth/password";
import { applyCatalogSeed, applySampleRows } from "../src/server/seed/apply";
import { products } from "../src/server/seed/catalog";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  holder.sql = sql;
}, 120_000);
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
beforeEach(async () => {
  jar.clear();
  await sql`truncate admins, shoppers, rate_limits, orders restart identity cascade`;
});

const PW = "correct horse battery";
let hashed: string;
async function make(email: string, role: "owner" | "admin" = "admin") {
  hashed ??= await hashPassword(PW);
  const [r] = await sql`insert into admins (email, name, role, password_hash) values (${email}, ${email}, ${role}, ${hashed}) returning id`;
  return String(r?.id);
}
async function loginAs(id: string) {
  jar.set(ADMIN_COOKIE, await insertAdminSession(id, sql));
}
const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("owner only: a plain admin is rejected on every action", () => {
  it("returns not found for each team and settings action and changes nothing", async () => {
    const owner = await make("o@example.com", "owner");
    const admin = await make("a@example.com");
    await loginAs(admin);
    const actions = [
      () => addTeamMember({}, form({ email: "n@example.com", name: "N", role: "owner", password: PW })),
      () => resetTeamPassword({}, form({ id: owner, password: "brand new password" })),
      () => removeTeamMember({}, form({ id: owner })),
      () => changeTeamRole({}, form({ id: owner, role: "admin" })),
      () => saveSettings({}, form({ free_min: "1" })),
      () => restoreStore({}, form({ confirm: "RESTORE" })),
    ];
    for (const run of actions) await expect(run()).rejects.toThrow("NOT_FOUND");
    expect(await sql`select 1 from admins`).toHaveLength(2);
    expect(await verifyPassword(PW, (await sql`select password_hash from admins where id = ${owner}`)[0]?.password_hash)).toBe(true);
  });

  it("sends a logged-out visitor to the login page", async () => {
    await expect(removeTeamMember({}, form({ id: "1" }))).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("team", () => {
  it("adds a person with a hashed password and rejects short passwords and duplicate emails", async () => {
    await make("o@example.com", "owner");
    expect(await addMember(sql, { email: " New@Example.com ", name: "New", role: "admin", password: "long enough pw" })).toEqual({ ok: true });
    const [row] = await sql`select password_hash, role from admins where email = 'new@example.com'`;
    expect(row?.password_hash).toMatch(/^scrypt\$/);
    expect(row?.password_hash).not.toContain("long enough pw");
    expect(await addMember(sql, { email: "x@example.com", name: "X", role: "admin", password: "short" })).toMatchObject({ ok: false, fieldErrors: { password: expect.any(String) } });
    expect(await addMember(sql, { email: "NEW@example.com", name: "N", role: "admin", password: "long enough pw" })).toMatchObject({ ok: false });
  });

  it("reset password changes the hash and deletes that person's sessions only", async () => {
    const a = await make("a@example.com");
    const b = await make("b@example.com");
    const ta = await insertAdminSession(a, sql);
    const tb = await insertAdminSession(b, sql);
    expect(await resetPassword(sql, a, "a brand new password")).toEqual({ ok: true });
    expect(await findAdminByToken(ta, sql)).toBeNull();
    expect(await findAdminByToken(tb, sql)).not.toBeNull();
    const [row] = await sql`select password_hash from admins where id = ${a}`;
    expect(await verifyPassword("a brand new password", row?.password_hash)).toBe(true);
  });

  it("a removed admin's session stops working at once", async () => {
    await make("o@example.com", "owner");
    const a = await make("a@example.com");
    const token = await insertAdminSession(a, sql);
    expect(await findAdminByToken(token, sql)).not.toBeNull();
    expect(await removeMember(sql, a)).toEqual({ ok: true });
    expect(await findAdminByToken(token, sql)).toBeNull();
    expect(await sql`select 1 from admin_sessions where admin_id = ${a}`).toHaveLength(0);
  });

  it("the last owner cannot be removed or demoted, not even by themselves", async () => {
    const o = await make("o@example.com", "owner");
    expect(await removeMember(sql, o)).toEqual({ ok: false, error: LAST_OWNER });
    expect(await changeRole(sql, o, "admin")).toEqual({ ok: false, error: LAST_OWNER });
    const o2 = await make("o2@example.com", "owner");
    expect(await changeRole(sql, o, "admin")).toEqual({ ok: true });
    expect(await removeMember(sql, o2)).toEqual({ ok: false, error: LAST_OWNER });
  });

  it("two owners removing each other at the same time leave one owner", async () => {
    for (let i = 0; i < 5; i++) {
      await sql`truncate admins restart identity cascade`;
      const a = await make("a@example.com", "owner");
      const b = await make("b@example.com", "owner");
      const results = await Promise.all([removeMember(sql, a), removeMember(sql, b)]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      const [n] = await sql`select count(*)::int as n from admins where role = 'owner' and active = true`;
      expect(n?.n).toBe(1);
    }
  });
});

describe("settings", () => {
  it("saves new values that the store readers then see, and rejects bad input", async () => {
    await applyCatalogSeed(sql);
    await make("o@example.com", "owner");
    await loginAs((await sql`select id from admins`)[0]!.id);
    const cur = await readSettingsValues(sql);
    const good: Record<string, string> = { free_min: "1,200", delivery_fee: "50.5" };
    cur.giftBoxes.forEach((b, i) => Object.assign(good, { [`box_${i}_label`]: b.label, [`box_${i}_jars`]: String(b.jars), [`box_${i}_price`]: "99" }));
    cur.pinZones.forEach((z, i) => Object.assign(good, { [`zone_${i}_min`]: "1", [`zone_${i}_max`]: "9" }));
    expect(await saveSettings({}, form(good))).toMatchObject({ done: expect.any(String) });
    const after = await readSettingsValues(sql);
    expect(after.freeDeliveryMinPaise).toBe(120_000);
    expect(after.deliveryFeePaise).toBe(5050);
    expect(after.giftBoxes.map((b) => b.pricePaise)).toEqual(cur.giftBoxes.map(() => 9900));
    expect(after.giftBoxes.map((b) => b.key)).toEqual(cur.giftBoxes.map((b) => b.key));

    const bad = await saveSettings({}, form({ ...good, free_min: "-5", zone_0_min: "9", zone_0_max: "2" }));
    expect(bad.fieldErrors).toMatchObject({ free_min: expect.any(String), zone_0_max: expect.any(String) });
    expect((await readSettingsValues(sql)).freeDeliveryMinPaise).toBe(120_000);
  });

  it("parses rupees", () => {
    expect(rupeesToPaise("79")).toBe(7900);
    expect(rupeesToPaise("1,299.5")).toBe(129_950);
    for (const bad of ["", "-1", "1e3", "1.234", "abc"]) expect(rupeesToPaise(bad)).toBeNull();
    expect(parseSettingsForm(new FormData(), { freeDeliveryMinPaise: 0, deliveryFeePaise: 0, giftBoxes: [], pinZones: [] }).values).toBeUndefined();
  });
});

describe("restore original store", () => {
  it("resets the catalogue, replaces orders and shoppers with the sample data, keeps admins", async () => {
    await applyCatalogSeed(sql);
    const owner = await make("o@example.com", "owner");
    await make("a@example.com");
    const token = await insertAdminSession(owner, sql);
    const [sz] = await sql`select id from product_sizes order by id limit 1`;
    const [shopper] = await sql`insert into shoppers (email, name, password_hash) values ('s@example.com', 'S', 'x') returning id`;
    await sql`insert into shopper_sessions (shopper_id, token_hash, expires_at) values (${shopper!.id}, 'h', now() + interval '1 day')`;
    await sql`insert into cart_lines (shopper_id, size_id, qty) values (${shopper!.id}, ${sz!.id}, 1)`;
    const [order] = await sql`insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, payment_method, subtotal_paise, total_paise)
      values ('KL-T1', ${shopper!.id}, 's@example.com', '9876543210', 'S', 'l', 'c', 's', '110001', 'upi', 100, 100) returning id`;
    await sql`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty) values (${order!.id}, ${sz!.id}, 'P', 'L', 100, 1)`;
    // Dirty the sample shopper (clean seed first, as migration 007 would leave it) and add a real shopper.
    await sql.begin((tx) => applySampleRows(tx));
    const [me0] = await sql`select id from shoppers where seed_role = 'sample_shopper'`;
    await sql`update shoppers set password_hash = 'x' where id = ${me0!.id}`;
    await sql`insert into shopper_sessions (shopper_id, token_hash, expires_at) values (${me0!.id}, 'h2', now() + interval '1 day')`;
    await sql`insert into cart_lines (shopper_id, size_id, qty) values (${me0!.id}, ${sz!.id}, 2)`;
    await sql`insert into addresses (shopper_id, recipient, phone, line1, city, state, pin) values (${me0!.id}, 'S', '5000000001', 'Extra Road', 'c', 's', '110001')`;
    await sql`insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_city, ship_state, ship_pin, payment_method, subtotal_paise, total_paise)
      values ('KL-T2', ${me0!.id}, 'sample.shopper@example.com', '5000000001', 'S', 'l', 'c', 's', '110001', 'cod', 100, 100)`;
    await sql`insert into shoppers (email, name, password_hash) values ('real@example.com', 'R', 'x')`;
    // Edits and additions that restore must undo.
    await sql`update product_sizes set price_paise = 1, stock = 0`;
    await sql`update products set status = 'archived'`;
    await sql`update settings set value = '5'::jsonb where key = 'delivery_fee_paise'`;
    await sql`insert into categories (slug, name, hindi_name, sort, status) values ('extra', 'Extra', 'x', 99, 'visible')`;
    await sql`insert into discount_codes (code, kind, value, min_subtotal_paise, active) values ('MINE', 'flat', 100, 0, true)`;
    await sql`insert into settings (key, value) values ('junk', '1'::jsonb)`;

    await restoreOriginalStore(sql);

    const [p] = await sql`select count(*)::int as n from products where status = 'published'`;
    expect(p?.n).toBe(products.length);
    const [stock] = await sql`select count(*)::int as n from product_sizes where price_paise = 1`;
    expect(stock?.n).toBe(0);
    expect((await readSettingsValues(sql)).deliveryFeePaise).toBe(7900);
    expect(await sql`select 1 from categories where slug = 'extra'`).toHaveLength(0);
    expect(await sql`select 1 from discount_codes where code = 'MINE'`).toHaveLength(0);
    expect(await sql`select 1 from settings where key = 'junk'`).toHaveLength(0);
    for (const t of ["shopper_sessions", "cart_lines", "gift_boxes"]) {
      expect(await sql.unsafe(`select 1 from ${t}`)).toHaveLength(0);
    }
    expect(await sql`select 1 from shoppers where email in ('s@example.com', 'real@example.com')`).toHaveLength(0);
    expect(await sql`select 1 from orders where order_number = 'KL-T1' or order_number = 'KL-T2'`).toHaveLength(0);
    expect(await sql`select 1 from addresses where line1 = 'Extra Road'`).toHaveLength(0);
    expect(await sql`select 1 from shoppers where seed_role is null`).toHaveLength(0);
    const [sh] = await sql`select count(*)::int as n from shoppers`;
    expect(sh?.n).toBe(sampleShoppers.length);
    const [ad] = await sql`select count(*)::int as n from addresses`;
    expect(ad?.n).toBe(sampleShoppers.reduce((n, x) => n + x.addresses.length, 0));
    const [od] = await sql`select count(*)::int as n from orders`;
    expect(od?.n).toBe(sampleOrders.length);
    const [it2] = await sql`select count(*)::int as n from order_items`;
    expect(it2?.n).toBe(sampleOrders.reduce((n, o) => n + o.items.length, 0));
    const [me] = await sql`select id, password_hash from shoppers where seed_role = 'sample_shopper'`;
    expect(me?.password_hash).toBeNull();
    const mine = await sql`select order_number, status, payment_method from orders where shopper_id = ${me!.id} order by order_number`;
    const want = sampleOrders.filter((o) => o.shopperEmail === "sample.shopper@example.com").sort((a, b) => a.orderNumber.localeCompare(b.orderNumber));
    expect(mine.map((r) => [r.order_number, r.status, r.payment_method])).toEqual(want.map((o) => [o.orderNumber, o.status, o.method]));
    const all = await sql`select order_number, status, payment_method from orders order by order_number`;
    expect(all.map((r) => [r.order_number, r.status, r.payment_method])).toEqual(
      [...sampleOrders].sort((a, b) => a.orderNumber.localeCompare(b.orderNumber)).map((o) => [o.orderNumber, o.status, o.method]),
    );
    const [recent] = await sql`select count(*)::int as n from orders where created_at > now() - interval '60 days' and created_at <= now()`;
    expect(recent?.n).toBe(sampleOrders.length);
    expect(await sql`select 1 from admins`).toHaveLength(2);
    expect(await findAdminByToken(token, sql)).not.toBeNull();
  });

  it("moves a seed product back from an admin-made category", async () => {
    await applyCatalogSeed(sql);
    const slug = products[0]!.slug;
    const [seedCat] = await sql`select category_id from products where slug = ${slug}`;
    await sql`insert into categories (slug, name, hindi_name, sort, status) values ('extra', 'Extra', 'x', 99, 'visible')`;
    await sql`update products set category_id = (select id from categories where slug = 'extra') where slug = ${slug}`;

    await restoreOriginalStore(sql);

    const [after] = await sql`select category_id from products where slug = ${slug}`;
    expect(after?.category_id).toBe(seedCat?.category_id);
    expect(await sql`select 1 from categories where slug = 'extra'`).toHaveLength(0);
  });

  it("needs the typed phrase and is rate limited", async () => {
    await applyCatalogSeed(sql);
    const o = await make("o@example.com", "owner");
    await loginAs(o);
    expect(await restoreStore({}, form({ confirm: "restore" }))).toMatchObject({ error: expect.any(String) });
    for (let i = 0; i < 3; i++) expect(await restoreStore({}, form({ confirm: "RESTORE" }))).toMatchObject({ done: expect.any(String) });
    expect(await restoreStore({}, form({ confirm: "RESTORE" }))).toMatchObject({ error: expect.stringContaining("too often") });
  });
});
