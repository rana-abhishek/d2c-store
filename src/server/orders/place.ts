import "server-only";
import { randomInt } from "node:crypto";
import type { Sql } from "postgres";
import { getCart, type Cart } from "../cart";
import { getSql } from "../db";
import type { PaymentMethod } from "../payment";
import type { DeclineResult, OrderRequest, PlacedItem, PlacedOrder, PlaceResult } from "./types";

export const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_GONE = "This checkout page has expired. Please check your details and try again.";
const MAX_NUMBER_TRIES = 6;

/** Thrown inside the transaction so a refusal after stock or code use was taken undoes those writes. */
class Refused extends Error {
  constructor(readonly result: Extract<PlaceResult, { ok: false }>) {
    super(result.message);
  }
}

const newOrderNumber = () => `KL-${String(randomInt(0, 1_000_000)).padStart(6, "0")}`;

type PgError = { code?: string; constraint_name?: string };
const clash = (e: unknown, constraint: string) => (e as PgError)?.code === "23505" && (e as PgError)?.constraint_name === constraint;

/** The order already made for this token, if any. Only the owner's. */
export async function findByToken(shopperId: string, token: string, sql: Sql = getSql()) {
  if (!TOKEN_RE.test(token)) return null;
  const [row] = await sql`select order_number, status, shopper_id::text as shopper_id from orders where checkout_token = ${token}`;
  if (!row || row.shopper_id !== shopperId) return null;
  return { orderNumber: row.order_number as string, status: row.status as string };
}

const hasLines = (cart: Cart) => cart.items.length + cart.boxes.length > 0;

/** The first line that cannot be bought as asked, in words the shopper can act on. */
function stockProblem(cart: Cart): string | null {
  for (const i of cart.items) {
    if (!i.available) return `${i.productName} (${i.sizeLabel}): ${i.note ?? "No longer available"}.`;
    if (i.qty < i.requestedQty) return `${i.productName} (${i.sizeLabel}): ${i.note}`;
  }
  for (const b of cart.boxes) if (!b.available) return `${b.label}: ${b.unavailableNote ?? "No longer available"}.`;
  return null;
}

/** Retries only when the random order number happens to exist already. */
async function withOrderNumber<T>(run: (orderNumber: string) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run(newOrderNumber());
    } catch (e) {
      if (attempt < MAX_NUMBER_TRIES && clash(e, "orders_order_number_key")) continue;
      throw e;
    }
  }
}

/**
 * Places a paid order in ONE transaction: lock the size rows (in id order), check every line (gift box jars too) against
 * the locked stock, reprice from the database, insert the order and its item snapshots, take the stock, count the discount
 * code, and empty the cart. Anything short and the whole thing is undone and the cart is untouched.
 */
export async function placeOrder(req: OrderRequest, paymentRef: string, sql: Sql = getSql()): Promise<PlaceResult> {
  if (!TOKEN_RE.test(req.checkoutToken)) return { ok: false, reason: "token", message: TOKEN_GONE };
  try {
    return await withOrderNumber((orderNumber) => sql.begin((tx) => placeInTx(tx as unknown as Sql, req, paymentRef, orderNumber)));
  } catch (e) {
    if (e instanceof Refused) return e.result;
    // Two submits of the same form at the same moment: the second hits the unique token, so hand back the first order.
    if (clash(e, "orders_checkout_token_key")) {
      const first = await findByToken(req.shopperId, req.checkoutToken, sql);
      if (first?.status === "placed") return { ok: true, orderNumber: first.orderNumber, duplicate: true };
      return { ok: false, reason: "token", message: TOKEN_GONE };
    }
    throw e;
  }
}

async function placeInTx(tx: Sql, req: OrderRequest, paymentRef: string, orderNumber: string): Promise<PlaceResult> {
  const { shopperId } = req;
  // One order at a time per shopper, so a double submit waits here and then sees the first order by its token.
  await tx`select id from shoppers where id = ${shopperId} for update`;
  const existing = await findByToken(shopperId, req.checkoutToken, tx);
  if (existing) {
    return existing.status === "placed"
      ? { ok: true, orderNumber: existing.orderNumber, duplicate: true }
      : { ok: false, reason: "token", message: TOKEN_GONE };
  }

  // Lock the cart lines, so a quantity change or removal in another tab waits until we are done (the shopper row lock
  // above already makes a new line wait, because the line's foreign key needs that row). The order, the stock and the
  // clean-up at the end all come from these lines.
  const snapshot = (await tx`select id::text as id, gift_box_id::text as box_id from cart_lines where shopper_id = ${shopperId} order by id for update`) as unknown as { id: string; box_id: string | null }[];

  // Units needed per size: plain lines plus the jars in each gift box.
  const needs = await tx`
    select size_id::text as size_id, sum(q)::int as need from (
      select size_id, qty as q from cart_lines where shopper_id = ${shopperId} and size_id is not null
      union all
      select i.size_id, i.qty from cart_lines l join gift_box_items i on i.gift_box_id = l.gift_box_id where l.shopper_id = ${shopperId}
    ) t group by size_id order by size_id`;
  const ids = needs.map((n) => n.size_id as string);
  // Lock in id order so two orders can never wait on each other.
  if (ids.length) await tx`select id from product_sizes where id in ${tx(ids)} order by id for update`;

  const cart = await getCart(shopperId, tx);
  if (!hasLines(cart)) return { ok: false, reason: "empty", message: "Your cart is empty." };
  // A saved code that stopped working would silently raise the total: stop and let the shopper decide.
  if (cart.code && !cart.codeApplied) {
    return { ok: false, reason: "code", message: `${cart.code} cannot be used: ${cart.codeProblem ?? "it is not valid"} Remove it from your cart to continue.` };
  }
  const problem = stockProblem(cart);
  if (problem) return { ok: false, reason: "stock", message: problem };

  for (const n of needs) {
    const rows = await tx`update product_sizes set stock = stock - ${n.need} where id = ${n.size_id} and stock >= ${n.need} returning id`;
    if (rows.length === 0) throw new Refused({ ok: false, reason: "stock", message: "An item in your cart just sold out." });
  }

  if (cart.codeApplied && cart.code) {
    const used = await tx`update discount_codes set used_count = used_count + 1 where code = ${cart.code} and (max_uses is null or used_count < max_uses) returning code`;
    if (used.length === 0) throw new Refused({ ok: false, reason: "code", message: `${cart.code} has just been used up. Remove it from your cart and try again.` });
  }

  const { ship } = req;
  const [order] = await tx`
    insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
      status, payment_method, payment_ref, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code, checkout_token, placed_at)
    values (${orderNumber}, ${shopperId}, ${req.email}, ${ship.phone}, ${ship.recipient}, ${ship.line1}, ${ship.line2}, ${ship.city}, ${ship.state}, ${ship.pin},
      'placed', ${req.method}, ${paymentRef}, ${cart.subtotalPaise}, ${cart.discountPaise}, ${cart.deliveryPaise}, ${cart.totalPaise},
      ${cart.codeApplied ? cart.code : null}, ${req.checkoutToken}, now())
    returning id`;
  const orderId = order!.id as string;

  for (const i of cart.items) {
    await tx`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty)
      values (${orderId}, ${i.sizeId}, ${i.productName}, ${i.sizeLabel}, ${i.unitPaise}, ${i.qty})`;
  }
  if (cart.boxes.length) {
    const jars = await tx`
      select l.id::text as line_id, i.size_id::text as size_id, i.qty, s.label, s.price_paise, p.name
      from cart_lines l
      join gift_box_items i on i.gift_box_id = l.gift_box_id
      join product_sizes s on s.id = i.size_id
      join products p on p.id = s.product_id
      where l.shopper_id = ${shopperId} order by l.id, i.size_id`;
    let group = 0;
    for (const b of cart.boxes) {
      group++;
      let first = true;
      for (const j of jars.filter((r) => r.line_id === b.lineId)) {
        await tx`insert into order_items (order_id, size_id, product_name, size_label, unit_price_paise, qty, gift_group, gift_box_label, gift_box_price_paise, gift_box_note)
          values (${orderId}, ${j.size_id}, ${j.name}, ${j.label}, ${j.price_paise}, ${j.qty}, ${group},
            ${first ? b.label : null}, ${first ? b.linePaise : null}, ${first ? b.note || null : null})`;
        first = false;
      }
    }
  }

  const lineIds = snapshot.map((l) => l.id);
  const boxIds = snapshot.flatMap((l) => (l.box_id ? [l.box_id] : []));
  if (lineIds.length) await tx`delete from cart_lines where id in ${tx(lineIds)}`;
  if (boxIds.length) await tx`delete from gift_boxes where id in ${tx(boxIds)}`;
  await tx`update shoppers set cart_discount_code = null where id = ${shopperId}`;
  return { ok: true, orderNumber, duplicate: false };
}

/** A declined payment: remember the attempt as `payment_failed`. Stock and the cart are not touched. */
export async function recordDeclined(req: OrderRequest, sql: Sql = getSql()): Promise<DeclineResult> {
  if (!TOKEN_RE.test(req.checkoutToken)) return { ok: false, reason: "token", message: TOKEN_GONE };
  const existing = await findByToken(req.shopperId, req.checkoutToken, sql);
  if (existing) return existing.status === "payment_failed" ? { ok: true, orderNumber: existing.orderNumber } : { ok: false, reason: "token", message: TOKEN_GONE };
  const cart = await getCart(req.shopperId, sql);
  if (!hasLines(cart)) return { ok: false, reason: "empty", message: "Your cart is empty." };
  const { ship } = req;
  const orderNumber = await withOrderNumber(async (n) => {
    const rows = await sql`
      insert into orders (order_number, shopper_id, email, phone, ship_recipient, ship_line1, ship_line2, ship_city, ship_state, ship_pin,
        status, payment_method, subtotal_paise, discount_paise, delivery_paise, total_paise, discount_code, checkout_token, payment_failed_at)
      values (${n}, ${req.shopperId}, ${req.email}, ${ship.phone}, ${ship.recipient}, ${ship.line1}, ${ship.line2}, ${ship.city}, ${ship.state}, ${ship.pin},
        'payment_failed', ${req.method}, ${cart.subtotalPaise}, ${cart.discountPaise}, ${cart.deliveryPaise}, ${cart.totalPaise},
        ${cart.codeApplied ? cart.code : null}, ${req.checkoutToken}, now())
      on conflict (checkout_token) where checkout_token is not null do nothing
      returning order_number`;
    return (rows[0]?.order_number as string | undefined) ?? null;
  });
  return orderNumber ? { ok: true, orderNumber } : { ok: false, reason: "token", message: TOKEN_GONE };
}

/** A placed order for its owner only (the confirmation page). Null for other shoppers' orders and for failed payments. */
export async function getPlacedOrder(shopperId: string, orderNumber: string, sql: Sql = getSql()): Promise<PlacedOrder | null> {
  if (!/^KL-\d{6}$/.test(orderNumber)) return null;
  const [o] = await sql`select * from orders where order_number = ${orderNumber} and shopper_id = ${shopperId} and status <> 'payment_failed' and status <> 'pending_payment'`;
  if (!o) return null;
  const rows = await sql`select * from order_items where order_id = ${o.id} order by id`;
  const items: PlacedItem[] = rows.map((r) => ({
    productName: r.product_name, sizeLabel: r.size_label, unitPaise: Number(r.unit_price_paise), qty: Number(r.qty),
    giftGroup: r.gift_group === null ? null : Number(r.gift_group), giftBoxLabel: r.gift_box_label,
    giftBoxPaise: r.gift_box_price_paise === null ? null : Number(r.gift_box_price_paise), giftBoxNote: r.gift_box_note,
  }));
  return {
    orderNumber: o.order_number, status: o.status, recipient: o.ship_recipient, line1: o.ship_line1, line2: o.ship_line2,
    city: o.ship_city, state: o.ship_state, pin: o.ship_pin, subtotalPaise: Number(o.subtotal_paise), discountPaise: Number(o.discount_paise),
    deliveryPaise: Number(o.delivery_paise), totalPaise: Number(o.total_paise), discountCode: o.discount_code,
    paymentMethod: o.payment_method as PaymentMethod, placedAt: o.placed_at ?? o.created_at, items,
  };
}
