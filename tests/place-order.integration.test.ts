import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { addToCart, setLineQty } from "../src/server/cart";
import { saveCode } from "../src/server/discount";
import { createShopper } from "../src/server/auth/shoppers";
import { findByToken, getPlacedOrder, placeOrder, recordDeclined } from "../src/server/orders/place";
import type { OrderRequest } from "../src/server/orders/types";
import { applyCatalogSeed } from "../src/server/seed/apply";
import { DEFAULT_GIFT_BOXES } from "../src/server/settings";
import { freshSchema, startTestDb, type TestDb } from "./db";
import { randomUUID } from "node:crypto";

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
beforeEach(async () => {
  await applyCatalogSeed(sql);
  await sql`truncate shoppers, orders restart identity cascade`;
  me = await createShopper({ email: "meera@example.com", name: "Meera", passwordHash: "h" }, sql);
  other = await createShopper({ email: "dev@example.com", name: "Dev", passwordHash: "h" }, sql);
});

const ship = { recipient: "Meera", phone: "9000000001", line1: "12 Example Road", line2: "", city: "Pune", state: "Maharashtra", pin: "411001" };
const req = (shopperId: string, token = randomUUID()): OrderRequest => ({ shopperId, email: "x@example.com", ship, method: "upi", checkoutToken: token });

async function sizes(n: number) {
  return (await sql`select s.id::text as id from product_sizes s join products p on p.id = s.product_id
    where s.active and p.status = 'published' order by s.id limit ${n}`).map((r) => r.id as string);
}
async function setSize(id: string, stock: number, price = 30_000) {
  await sql`update product_sizes set stock = ${stock}, price_paise = ${price} where id = ${id}`;
}
async function giftBox(shopperId: string, jars: { sizeId: string; qty: number }[], note: string) {
  const [gb] = await sql`insert into gift_boxes (shopper_id, box_key, note) values (${shopperId}, ${DEFAULT_GIFT_BOXES[0]!.key}, ${note}) returning id::text as id`;
  for (const j of jars) await sql`insert into gift_box_items (gift_box_id, size_id, qty) values (${gb!.id}, ${j.sizeId}, ${j.qty})`;
  await sql`insert into cart_lines (shopper_id, gift_box_id, qty) values (${shopperId}, ${gb!.id}, 1)`;
}
const stockOf = async (id: string) => Number((await sql`select stock from product_sizes where id = ${id}`)[0]!.stock);
const cartRows = async (id: string) => Number((await sql`select count(*) as n from cart_lines where shopper_id = ${id}`)[0]!.n);

describe("placeOrder", () => {
  it("two shoppers race for the last jar: exactly one wins, stock ends at 0", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 1);
    await addToCart(me, id!, "1", sql);
    await addToCart(other, id!, "1", sql);
    const results = await Promise.all([placeOrder(req(me), "SIM-UPI-AAAA", sql), placeOrder(req(other), "SIM-UPI-BBBB", sql)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const lost = results.find((r) => !r.ok);
    expect(lost).toMatchObject({ ok: false, reason: "stock" });
    expect(await stockOf(id!)).toBe(0);
    expect(Number((await sql`select count(*) as n from orders where status = 'placed'`)[0]!.n)).toBe(1);
    // The loser keeps their cart.
    const loserId = results[0]!.ok ? other : me;
    expect(await cartRows(loserId)).toBe(1);
  });

  it("many at once never push stock below zero", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 3);
    const shoppers = [me, other];
    for (let i = 0; i < 6; i++) shoppers.push(await createShopper({ email: `s${i}@example.com`, name: "S", passwordHash: "h" }, sql));
    for (const s of shoppers) await addToCart(s, id!, "1", sql);
    const results = await Promise.all(shoppers.map((s) => placeOrder(req(s), "SIM-UPI-AAAA", sql)));
    expect(results.filter((r) => r.ok)).toHaveLength(3);
    expect(await stockOf(id!)).toBe(0);
  });

  it("ignores browser-supplied prices: totals come from the database and the code", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 5, 40_000);
    await sql`insert into discount_codes (code, kind, value) values ('TEN', 'percent', 10)`;
    await addToCart(me, id!, "2", sql);
    await saveCode(me, "TEN", sql);
    // Extra fields a hostile browser might add are not part of the request type; they cannot reach the order.
    const forged = { ...req(me), totalPaise: 1, unitPaise: 1, stock: 999, discountPaise: 79_999 } as OrderRequest;
    const r = await placeOrder(forged, "SIM-UPI-AAAA", sql);
    expect(r).toMatchObject({ ok: true });
    const [o] = await sql`select * from orders where order_number = ${r.ok ? r.orderNumber : ""}`;
    expect(Number(o!.subtotal_paise)).toBe(80_000);
    expect(Number(o!.discount_paise)).toBe(8_000);
    expect(Number(o!.delivery_paise)).toBe(7_900); // 72,000 paise after the code is below the free delivery limit
    expect(Number(o!.total_paise)).toBe(79_900);
  });

  it("snapshots items, clears the cart and code, counts the code, sets status and payment ref", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 5, 40_000);
    await sql`insert into discount_codes (code, kind, value, max_uses) values ('ONCE', 'flat', 5000, 1)`;
    await addToCart(me, id!, "2", sql);
    await saveCode(me, "ONCE", sql);
    const r = await placeOrder(req(me), "SIM-UPI-Q7Q7", sql);
    expect(r).toMatchObject({ ok: true, orderNumber: expect.stringMatching(/^KL-\d{6}$/) });
    const [o] = await sql`select * from orders`;
    expect(o).toMatchObject({ status: "placed", payment_method: "upi", payment_ref: "SIM-UPI-Q7Q7", discount_code: "ONCE" });
    expect(o!.placed_at).toBeInstanceOf(Date);
    const items = await sql`select * from order_items`;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ qty: 2, unit_price_paise: "40000" });
    expect(await stockOf(id!)).toBe(3);
    expect(await cartRows(me)).toBe(0);
    expect((await sql`select cart_discount_code from shoppers where id = ${me}`)[0]!.cart_discount_code).toBeNull();
    expect(Number((await sql`select used_count from discount_codes where code = 'ONCE'`)[0]!.used_count)).toBe(1);
    // Only the owner can read it.
    expect(await getPlacedOrder(me, r.ok ? r.orderNumber : "", sql)).toMatchObject({ totalPaise: 82_900, discountPaise: 5_000 });
    expect(await getPlacedOrder(other, r.ok ? r.orderNumber : "", sql)).toBeNull();
  });

  it("a used-up code fails the whole order and leaves stock and cart alone", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 5);
    await sql`insert into discount_codes (code, kind, value, max_uses) values ('ONE', 'flat', 1000, 1)`;
    await addToCart(me, id!, "1", sql);
    await addToCart(other, id!, "1", sql);
    await saveCode(me, "ONE", sql);
    await saveCode(other, "ONE", sql);
    const results = await Promise.all([placeOrder(req(me), "SIM-UPI-AAAA", sql), placeOrder(req(other), "SIM-UPI-BBBB", sql)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ reason: "code" });
    expect(await stockOf(id!)).toBe(4);
    expect(Number((await sql`select used_count from discount_codes where code = 'ONE'`)[0]!.used_count)).toBe(1);
  });

  it("single-use code race: one order, the loser's stock is returned, used_count is 1", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 10);
    await sql`insert into discount_codes (code, kind, value, max_uses) values ('RACE', 'flat', 1000, 1)`;
    await addToCart(me, id!, "2", sql);
    await addToCart(other, id!, "3", sql);
    await saveCode(me, "RACE", sql);
    await saveCode(other, "RACE", sql);
    const results = await Promise.all([placeOrder(req(me), "SIM-UPI-AAAA", sql), placeOrder(req(other), "SIM-UPI-BBBB", sql)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ ok: false, reason: "code" });
    const winnerQty = results[0]!.ok ? 2 : 3;
    expect(await stockOf(id!)).toBe(10 - winnerQty);
    expect(Number((await sql`select used_count from discount_codes where code = 'RACE'`)[0]!.used_count)).toBe(1);
    expect(Number((await sql`select count(*) as n from orders where status = 'placed'`)[0]!.n)).toBe(1);
  });

  it("a refusal after part of the stock was taken leaves all stock and code use as before", async () => {
    const [a, b] = await sizes(2);
    await setSize(a!, 5);
    await setSize(b!, 5);
    await sql`insert into discount_codes (code, kind, value, max_uses) values ('KEEP', 'flat', 1000, 5)`;
    await addToCart(me, a!, "2", sql);
    await addToCart(me, b!, "2", sql);
    await saveCode(me, "KEEP", sql);
    // Order is by id as text. A trigger that swallows the update of the later size makes it "run short" after the first was taken.
    const [first, last] = [a!, b!].sort();
    await sql.unsafe(`create function skip_last() returns trigger language plpgsql as $$ begin return null; end $$`);
    await sql.unsafe(`create trigger skip_last before update on product_sizes for each row when (new.id::text = '${last}') execute function skip_last()`);
    try {
      const r = await placeOrder(req(me), "SIM-UPI-AAAA", sql);
      expect(r).toMatchObject({ ok: false, reason: "stock" });
      expect(await stockOf(first!)).toBe(5);
      expect(await stockOf(last!)).toBe(5);
      expect(Number((await sql`select used_count from discount_codes where code = 'KEEP'`)[0]!.used_count)).toBe(0);
      expect(Number((await sql`select count(*) as n from orders`)[0]!.n)).toBe(0);
      expect(await cartRows(me)).toBe(2);
    } finally {
      await sql.unsafe(`drop trigger skip_last on product_sizes`);
      await sql.unsafe(`drop function skip_last()`);
    }
  });

  it("the same checkout token gives one order, even sent twice at once", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 5);
    await addToCart(me, id!, "1", sql);
    const token = randomUUID();
    const [a, b] = await Promise.all([placeOrder(req(me, token), "SIM-UPI-AAAA", sql), placeOrder(req(me, token), "SIM-UPI-AAAA", sql)]);
    expect(a).toMatchObject({ ok: true });
    expect(b).toMatchObject({ ok: true });
    expect(a.ok && b.ok && a.orderNumber).toBe(b.ok && b.orderNumber);
    expect(Number((await sql`select count(*) as n from orders`)[0]!.n)).toBe(1);
    expect(await stockOf(id!)).toBe(4);
    // And later, again.
    expect(await placeOrder(req(me, token), "SIM-UPI-AAAA", sql)).toMatchObject({ ok: true, duplicate: true });
    expect(await stockOf(id!)).toBe(4);
  });

  it("gift box jars reduce stock", async () => {
    const [a, b] = await sizes(2);
    await setSize(a!, 5);
    await setSize(b!, 5);
    await giftBox(me, [{ sizeId: a!, qty: 2 }, { sizeId: b!, qty: 1 }], "For Dev");
    await addToCart(me, a!, "1", sql);
    const r = await placeOrder(req(me), "SIM-UPI-AAAA", sql);
    expect(r).toMatchObject({ ok: true });
    expect(await stockOf(a!)).toBe(2); // 2 jars in the box + 1 loose
    expect(await stockOf(b!)).toBe(4);
    const rows = await sql`select * from order_items where gift_group = 1 order by id`;
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ gift_box_note: "For Dev", gift_box_label: DEFAULT_GIFT_BOXES[0]!.label });
    expect(rows[1]!.gift_box_label).toBeNull();
  });

  it("a gift box jar that ran out fails the whole order and keeps stock and cart", async () => {
    const [a, b] = await sizes(2);
    await setSize(a!, 5);
    await setSize(b!, 1);
    await giftBox(me, [{ sizeId: a!, qty: 1 }, { sizeId: b!, qty: 1 }], "");
    await sql`update product_sizes set stock = 0 where id = ${b!}`;
    const r = await placeOrder(req(me), "SIM-UPI-AAAA", sql);
    expect(r).toMatchObject({ ok: false, reason: "stock" });
    expect(await stockOf(a!)).toBe(5);
    expect(await cartRows(me)).toBe(1);
    await addToCart(me, a!, "1", sql);
    expect(await placeOrder(req(me), "SIM-UPI-AAAA", sql)).toMatchObject({ ok: false, reason: "stock" });
    expect(await stockOf(a!)).toBe(5);
  });

  it("an empty cart is refused", async () => {
    expect(await placeOrder(req(me), "SIM-UPI-AAAA", sql)).toMatchObject({ ok: false, reason: "empty" });
  });
});

describe("cart changes while an order is placed", () => {
  it("a quantity change or new line made while the order is placed waits; stock taken equals what the order records", async () => {
    const [a, b] = await sizes(2);
    await setSize(a!, 5);
    await setSize(b!, 5);
    await addToCart(me, a!, "1", sql);
    const [line] = await sql`select id::text as id from cart_lines where shopper_id = ${me}`;
    let placing: Promise<unknown> = Promise.resolve();
    let edits: Promise<unknown> = Promise.resolve();
    // Hold the size row so the order is stuck after it has locked the cart.
    await sql.begin(async (tx) => {
      await tx`select id from product_sizes where id = ${a!} for update`;
      placing = placeOrder(req(me), "SIM-UPI-AAAA", sql);
      await new Promise((r) => setTimeout(r, 400));
      edits = Promise.all([setLineQty(me, line!.id, "3", sql), addToCart(me, b!, "2", sql)]);
      await new Promise((r) => setTimeout(r, 300));
    });
    expect(await placing).toMatchObject({ ok: true });
    await edits;
    const items = await sql`select size_id::text as size_id, qty from order_items`;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ size_id: a, qty: 1 });
    expect(await stockOf(a!)).toBe(4);
    expect(await stockOf(b!)).toBe(5);
    // The late line is a fresh cart line for a later order: not sold, not lost.
    expect(await cartRows(me)).toBe(1);
  });
});

describe("recordDeclined", () => {
  it("records payment_failed, moves no stock and keeps the cart", async () => {
    const [id] = await sizes(1);
    await setSize(id!, 5);
    await addToCart(me, id!, "2", sql);
    const token = randomUUID();
    const r = await recordDeclined(req(me, token), sql);
    expect(r).toMatchObject({ ok: true });
    const [o] = await sql`select * from orders`;
    expect(o).toMatchObject({ status: "payment_failed", payment_ref: null, placed_at: null });
    expect(o!.payment_failed_at).toBeInstanceOf(Date);
    expect(await stockOf(id!)).toBe(5);
    expect(await cartRows(me)).toBe(1);
    expect(await findByToken(me, token, sql)).toMatchObject({ status: "payment_failed" });
    expect(await getPlacedOrder(me, r.ok ? r.orderNumber : "", sql)).toBeNull();
    // The same token cannot later place an order; a fresh one can.
    expect(await placeOrder(req(me, token), "SIM-UPI-AAAA", sql)).toMatchObject({ ok: false, reason: "token" });
    expect(await placeOrder(req(me), "SIM-UPI-AAAA", sql)).toMatchObject({ ok: true });
  });
});
