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
const revalidated: string[] = [];
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => void revalidated.push(p) }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(f: T) => f }));
const holder = vi.hoisted(() => ({ sql: undefined as unknown }));
vi.mock("../src/server/db", () => ({ getSql: () => holder.sql }));

import { addToCart } from "../src/server/cart";
import { getProductBySlug, listProducts } from "../src/server/catalog";
import { deleteProduct, parseProductForm, rupeesToPaise, saveProduct, setProductStatus, slugify, getAdminProduct, listAdminProducts } from "../src/server/admin/products";
import { listAdminCategories, moveCategory, saveCategory, setCategoryStatus } from "../src/server/admin/categories";
import { checkPhoto, type Put, detectImage, MAX_PHOTO_BYTES, NOT_CONFIGURED, uploadPhoto } from "../src/server/admin/upload";
import { saveProductAction, deleteProductAction } from "../src/app/admin/(panel)/products/actions";
import { moveCategoryAction, categoryStatusAction } from "../src/app/admin/(panel)/categories/actions";
import { ADMIN_COOKIE, insertAdminSession } from "../src/server/admin/session";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { hashPassword } from "../src/server/auth/password";
import { insertOrder } from "./orders-fixture";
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
  revalidated.length = 0;
  await sql`truncate orders, admins, shoppers, products, categories restart identity cascade`;
  await applyCatalogSeed(sql);
});

const categoryId = async (slug = "pickles") => String((await sql`select id from categories where slug = ${slug}`)[0]!.id);
const base = async (over = {}) => ({
  name: "Tamarind Relish", categoryId: await categoryId(), shortLine: "Hot.", description: "", ingredients: "", allergens: "", shelfLife: "", storage: "", spiceLevel: 2,
  sizes: [{ label: "200 g", grams: 200, pricePaise: 25000, stock: 5, active: true }], ...over,
});
const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of Array.isArray(v) ? v : [v]) f.append(k, x);
  return f;
};
async function asAdmin() {
  const [a] = await sql`insert into admins (email, name, role, password_hash) values ('a@example.com', 'Asha', 'admin', ${await hashPassword("correct horse battery")}) returning id`;
  jar.set(ADMIN_COOKIE, await insertAdminSession(String(a!.id), sql));
}

describe("parsing", () => {
  it("turns rupees into paise and rejects negatives and junk", () => {
    expect(rupeesToPaise("320")).toBe(32000);
    expect(rupeesToPaise("320.5")).toBe(32050);
    expect(rupeesToPaise("0.99")).toBe(99);
    for (const bad of ["-5", "1e3", "12.345", "", "abc", "1,000"]) expect(rupeesToPaise(bad)).toBeNull();
  });
  it("rejects negative price and negative stock on the server", async () => {
    const mk = (price: string, stock: string) => parseProductForm(form({ name: "X", categoryId: "1", sizeId: [""], sizeLabel: ["1 kg"], sizeGrams: ["1000"], sizePrice: [price], sizeStock: [stock], sizeActive: ["0"] }));
    expect(mk("100", "3").ok).toBe(true);
    expect(mk("-100", "3")).toMatchObject({ ok: false });
    expect(mk("100", "-3")).toMatchObject({ ok: false });
  });
  it("makes safe slugs", () => {
    expect(slugify("  Café Méthi! Pickle ")).toBe("cafe-methi-pickle");
    expect(slugify("!!!", "product")).toBe("product");
  });
});

describe("product lifecycle and store visibility", () => {
  it("a new product is a draft with a unique slug; draft, hidden and archived never show; published does", async () => {
    const a = await saveProduct(await base(), {}, sql);
    const b = await saveProduct(await base(), {}, sql);
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    const pa = (await getAdminProduct(a.id, sql))!, pb = (await getAdminProduct(b.id, sql))!;
    expect([pa.slug, pb.slug]).toEqual(["tamarind-relish", "tamarind-relish-2"]);
    expect(pa.status).toBe("draft");
    const live = async () => (await getProductBySlug("tamarind-relish", sql)) !== null && (await listProducts({}, sql)).some((p) => p.slug === "tamarind-relish");
    expect(await live()).toBe(false);
    expect(await setProductStatus(a.id, "published", sql)).toEqual({ ok: true });
    expect(await live()).toBe(true);
    await setProductStatus(a.id, "hidden", sql);
    expect(await live()).toBe(false);
    await setProductStatus(a.id, "published", sql);
    expect(await live()).toBe(true);
    await sql`update products set status = 'archived' where id = ${a.id}`;
    expect(await live()).toBe(false);
  });

  it("cannot publish with no size on sale", async () => {
    const r = await saveProduct(await base({ sizes: [{ label: "1 kg", grams: 1000, pricePaise: 1, stock: 1, active: false }] }), {}, sql);
    if (!r.ok) throw new Error("save");
    expect(await setProductStatus(r.id, "published", sql)).toMatchObject({ ok: false });
  });

  it("hidden and draft products cannot be added to a cart; published ones can", async () => {
    const [sh] = await sql`insert into shoppers (email, name, password_hash) values ('s@example.com', 'S', 'x') returning id`;
    const r = await saveProduct(await base(), {}, sql);
    if (!r.ok) throw new Error("save");
    const p = (await getAdminProduct(r.id, sql))!;
    const size = p.sizes[0]!.id;
    expect(await addToCart(String(sh!.id), size, "1", sql)).toMatchObject({ ok: false, reason: "unavailable" });
    await setProductStatus(r.id, "published", sql);
    expect(await addToCart(String(sh!.id), size, "1", sql)).toMatchObject({ ok: true });
    await setProductStatus(r.id, "hidden", sql);
    expect(await addToCart(String(sh!.id), size, "1", sql)).toMatchObject({ ok: false });
  });

  it("editing keeps size ids (orders point at them) and updates price and stock", async () => {
    const r = await saveProduct(await base(), {}, sql);
    if (!r.ok) throw new Error("save");
    const p = (await getAdminProduct(r.id, sql))!;
    const again = await saveProduct({ ...p, name: "Tamarind Relish Hot", sizes: [{ ...p.sizes[0]!, pricePaise: 27500, stock: 9 }, { label: "400 g", grams: 400, pricePaise: 45000, stock: 2, active: true }] }, { id: r.id }, sql);
    expect(again.ok).toBe(true);
    const q = (await getAdminProduct(r.id, sql))!;
    expect(q.slug).toBe("tamarind-relish"); // the link does not change when the name does
    expect(q.sizes[0]).toMatchObject({ id: p.sizes[0]!.id, pricePaise: 27500, stock: 9 });
    expect(q.sizes).toHaveLength(2);
    expect(await listAdminProducts({ q: "hot" }, sql)).toHaveLength(1);
  });

  it("a second save after adding a size keeps one row and no error", async () => {
    const r = await saveProduct(await base(), {}, sql);
    if (!r.ok) throw new Error("setup");
    const p = (await getAdminProduct(r.id, sql))!;
    const first = await saveProduct({ ...p, sizes: [...p.sizes, { label: "500 g", grams: 500, pricePaise: 50000, stock: 3, active: true }] }, { id: r.id }, sql);
    expect(first.ok).toBe(true);
    // The form is remounted with fresh data, so the second save sends the new size with its id.
    const q = (await getAdminProduct(r.id, sql))!;
    expect(await saveProduct({ ...q, name: "Renamed" }, { id: r.id }, sql)).toEqual({ ok: true, id: r.id });
    expect((await getAdminProduct(r.id, sql))!.sizes.filter((s) => s.label === "500 g")).toHaveLength(1);
  });

  it("an archived product can only go back to draft", async () => {
    const r = await saveProduct(await base(), {}, sql);
    if (!r.ok) throw new Error("setup");
    await sql`update products set status = 'archived' where id = ${r.id}`;
    expect((await setProductStatus(r.id, "published", sql)).ok).toBe(false);
    expect((await setProductStatus(r.id, "hidden", sql)).ok).toBe(false);
    expect((await setProductStatus(r.id, "draft", sql)).ok).toBe(true);
  });

  it("rejects a size id that belongs to another product", async () => {
    const a = await saveProduct(await base(), {}, sql);
    const b = await saveProduct(await base({ name: "Other" }), {}, sql);
    if (!a.ok || !b.ok) throw new Error("save");
    const pa = (await getAdminProduct(a.id, sql))!;
    const r = await saveProduct({ ...(await getAdminProduct(b.id, sql))!, sizes: [pa.sizes[0]!] }, { id: b.id }, sql);
    expect(r.ok).toBe(false);
  });
});

describe("delete", () => {
  it("deletes a product that is in no order", async () => {
    const r = await saveProduct(await base(), {}, sql);
    if (!r.ok) throw new Error("save");
    expect(await deleteProduct(r.id, sql)).toEqual({ ok: true, result: "deleted" });
    expect(await getAdminProduct(r.id, sql)).toBeNull();
  });
  it("archives instead of deleting a product that is in an order, and the order stays readable", async () => {
    const [s] = await sql`select s.id, s.product_id from product_sizes s join products p on p.id = s.product_id where p.slug = 'raw-mango-pickle' limit 1`;
    await insertOrder(sql, { number: "KL-1", sizeId: String(s!.id) });
    expect(await deleteProduct(String(s!.product_id), sql)).toEqual({ ok: true, result: "archived" });
    const p = (await getAdminProduct(String(s!.product_id), sql))!;
    expect(p.status).toBe("archived");
    expect(await getProductBySlug("raw-mango-pickle", sql)).toBeNull();
    const [o] = await sql`select count(*)::int as n from order_items where size_id = ${s!.id}`;
    expect(o!.n).toBe(1);
  });
});

describe("categories", () => {
  it("turning a category off hides its products at once and reports how many", async () => {
    const [{ n }] = (await sql`select count(*)::int as n from products p join categories c on c.id = p.category_id where c.slug = 'pickles' and p.status = 'published'`) as unknown as [{ n: number }];
    expect(n).toBeGreaterThan(0);
    const id = await categoryId();
    const before = (await listProducts({}, sql)).length;
    expect(await setCategoryStatus(id, "hidden", sql)).toEqual({ ok: true, affected: n });
    expect((await listProducts({}, sql)).length).toBe(before - n);
    expect(await getProductBySlug("raw-mango-pickle", sql)).toBeNull();
    const [size] = await sql`select s.id from product_sizes s join products p on p.id = s.product_id where p.slug = 'raw-mango-pickle' limit 1`;
    const [sh] = await sql`insert into shoppers (email, name, password_hash) values ('s@example.com', 'S', 'x') returning id`;
    expect(await addToCart(String(sh!.id), String(size!.id), "1", sql)).toMatchObject({ ok: false });
    await setCategoryStatus(id, "visible", sql);
    expect((await listProducts({}, sql)).length).toBe(before);
  });
  it("adds, renames and reorders", async () => {
    const r = await saveCategory({ name: "Sweets", hindiName: "मिठाई" }, undefined, sql);
    if (!r.ok) throw new Error("save");
    let all = await listAdminCategories(sql);
    expect(all.map((c) => c.name)).toEqual(["Pickles", "Chutneys", "Spices", "Snacks", "Sweets"]);
    await moveCategory(r.id, "up", sql);
    await moveCategory(r.id, "up", sql);
    all = await listAdminCategories(sql);
    expect(all.map((c) => c.name)).toEqual(["Pickles", "Chutneys", "Sweets", "Spices", "Snacks"]);
    expect(await moveCategory(all[0]!.id, "up", sql)).toBe(false);
    await saveCategory({ name: "Mithai", hindiName: "" }, r.id, sql);
    expect((await listAdminCategories(sql)).find((c) => c.id === r.id)).toMatchObject({ name: "Mithai", slug: "sweets" });
  });
});

describe("photo upload", () => {
  const file = (bytes: number[] | Uint8Array, name = "p.jpg", type = "image/jpeg") => new File([new Uint8Array(bytes)], name, { type });
  const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46];
  const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0];
  const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];
  it("accepts real JPEG, PNG and WebP by content", () => {
    expect([detectImage(new Uint8Array(JPEG))?.ext, detectImage(new Uint8Array(PNG))?.ext, detectImage(new Uint8Array(WEBP))?.ext]).toEqual(["jpg", "png", "webp"]);
  });
  it("rejects SVG even when named .png and labelled image/png", async () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(await checkPhoto(file(svg, "x.png", "image/png"))).toMatchObject({ ok: false });
    expect(await checkPhoto(file(svg, "x.svg", "image/svg+xml"))).toMatchObject({ ok: false });
  });
  it("rejects a renamed file (HTML, PDF, GIF) and an empty file", async () => {
    for (const text of ["<html></html>", "%PDF-1.7", "GIF89a"]) expect(await checkPhoto(file(new TextEncoder().encode(text), "x.jpg"))).toMatchObject({ ok: false });
    expect(await checkPhoto(file([], "x.jpg"))).toMatchObject({ ok: false });
  });
  it("rejects an oversize file even if it starts like a JPEG", async () => {
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    big.set(JPEG);
    expect(await checkPhoto(file(big))).toMatchObject({ ok: false, error: expect.stringContaining("4 MB") });
  });
  it("says upload is not set up when there is no token, and does not call the store", async () => {
    const put = vi.fn();
    expect(await uploadPhoto(file(JPEG), put, "")).toEqual({ ok: false, error: NOT_CONFIGURED });
    expect(put).not.toHaveBeenCalled();
  });
  it("stores under a random name with the detected type, not the client's", async () => {
    const put = vi.fn<Put>(async (path) => ({ url: `https://blob.example/${path}` }));
    const r = await uploadPhoto(file(PNG, "evil.html", "text/html"), put, "tok");
    expect(r.ok && r.url).toMatch(/^https:\/\/blob\.example\/products\/[0-9a-f-]{36}\.png$/);
    expect(put.mock.calls[0]![2]).toEqual({ contentType: "image/png" });
  });
});

describe("only admins can change anything", () => {
  it("every action sends a visitor to the login page and changes nothing", async () => {
    const id = await categoryId();
    const f = form({ name: "Sneaky", categoryId: id, sizeId: [""], sizeLabel: ["1 kg"], sizeGrams: ["1000"], sizePrice: ["1"], sizeStock: ["1"], sizeActive: ["0"] });
    await expect(saveProductAction(null, {}, f)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(deleteProductAction("1")).rejects.toThrow("REDIRECT:/admin/login");
    await expect(categoryStatusAction(id, "hidden")).rejects.toThrow("REDIRECT:/admin/login");
    await expect(moveCategoryAction(id, "down")).rejects.toThrow("REDIRECT:/admin/login");
    expect(await sql`select 1 from products where name = 'Sneaky'`).toHaveLength(0);
    expect((await sql`select status from categories where id = ${id}`)[0]!.status).toBe("visible");
  });
  it("a shopper session is not an admin session", async () => {
    jar.set("kl_session", "whatever");
    await expect(deleteProductAction("1")).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("a deactivated admin is rejected at once", async () => {
    await asAdmin();
    await sql`update admins set active = false`;
    await expect(deleteProductAction("1")).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("an admin's save works and refreshes the store pages; a bad number saves nothing", async () => {
    await asAdmin();
    const id = await categoryId();
    const ok = form({ name: "Lime Pickle", categoryId: id, spiceLevel: "1", sizeId: [""], sizeLabel: ["200 g"], sizeGrams: ["200"], sizePrice: ["180.50"], sizeStock: ["4"], sizeActive: ["0"] });
    await expect(saveProductAction(null, {}, ok)).rejects.toThrow(/REDIRECT:\/admin\/products\/\d+\?created=1/);
    expect(revalidated).toContain("/");
    const [s] = await sql`select price_paise, active from product_sizes s join products p on p.id = s.product_id where p.slug = 'lime-pickle'`;
    expect(Number(s!.price_paise)).toBe(18050);
    expect(s!.active).toBe(true);
    const bad = form({ name: "Bad", categoryId: id, sizeId: [""], sizeLabel: ["1 kg"], sizeGrams: ["1000"], sizePrice: ["-1"], sizeStock: ["1"], sizeActive: ["0"] });
    expect(await saveProductAction(null, {}, bad)).toMatchObject({ fieldErrors: { size0: expect.any(String) } });
    expect(await sql`select 1 from products where name = 'Bad'`).toHaveLength(0);
  });
});
