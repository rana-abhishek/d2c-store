import "server-only";
import type { Sql } from "postgres";
import { lastTenDigits, normalizeOrderNumber, type OrderStatus } from "@/lib/orders";
import { getSql } from "../db";
import { cancelOrder } from "../orders/cancel";

export const PAGE_SIZE = 20;
export const LIST_STATUSES = ["placed", "packed", "shipped", "delivered", "cancelled", "payment_failed", "pending_payment"] as const;
export const isListStatus = (v: unknown): v is OrderStatus => typeof v === "string" && (LIST_STATUSES as readonly string[]).includes(v);

/**
 * The demo viewer sees only the seeded `SM-` orders. Not "orders of seeded shoppers": anyone can sign in as the
 * sample shopper and check out with a real name and address, and that order gets a `KL-` number.
 */
export const visibleTo = (sql: Sql, seededOnly: boolean) => (seededOnly ? sql`o.order_number like 'SM-%'` : sql`true`);

export type OrderRow = { number: string; status: OrderStatus; recipient: string; items: number; totalPaise: number; placedAt: Date | null; createdAt: Date };
export type OrderList = { rows: OrderRow[]; total: number; page: number; pages: number };

/** One page of orders, newest first. `q` matches an order number or the last ten digits of a phone. Pure reads. */
export async function listOrders(opts: { status?: string; q?: string; page?: number; seededOnly?: boolean }, sql: Sql = getSql()): Promise<OrderList> {
  const status = isListStatus(opts.status) ? opts.status : null;
  const q = (opts.q ?? "").trim().slice(0, 40);
  const number = normalizeOrderNumber(q);
  const phone = lastTenDigits(q);
  const search = q && !number && !phone ? "none" : q ? "some" : "off";
  const where = sql`where ${visibleTo(sql, opts.seededOnly ?? false)} and (${status}::text is null or o.status = ${status})
    and (${search} = 'off' or (${search} = 'some' and (o.order_number = ${number} or right(regexp_replace(o.phone, '\\D', '', 'g'), 10) = ${phone})))`;
  const [{ n }] = (await sql`select count(*)::int as n from orders o ${where}`) as unknown as [{ n: number }];
  const pages = Math.max(1, Math.ceil(n / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(opts.page ?? 1) || 1), pages);
  const rows = await sql`
    select o.order_number, o.status, o.ship_recipient, o.total_paise, o.placed_at, o.created_at,
      coalesce((select sum(qty) from order_items i where i.order_id = o.id), 0)::int as items
    from orders o ${where} order by o.created_at desc, o.id desc limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`;
  return {
    total: n, page, pages,
    rows: rows.map((r) => ({
      number: r.order_number, status: r.status, recipient: r.ship_recipient, items: r.items,
      totalPaise: Number(r.total_paise), placedAt: r.placed_at, createdAt: r.created_at,
    })),
  };
}

export type OrderItem = {
  productName: string; sizeLabel: string; unitPaise: number; qty: number;
  giftGroup: number | null; giftBoxLabel: string | null; giftBoxPaise: number | null; giftBoxNote: string | null;
};
export type OrderDetail = {
  number: string; status: OrderStatus; email: string; phone: string;
  recipient: string; line1: string; line2: string; city: string; state: string; pin: string;
  paymentMethod: string; paymentRef: string | null;
  subtotalPaise: number; discountPaise: number; deliveryPaise: number; totalPaise: number; discountCode: string | null;
  timeline: { label: string; at: Date }[];
  items: OrderItem[];
};

export async function getOrder(rawNumber: string, sql: Sql = getSql(), seededOnly = false): Promise<OrderDetail | null> {
  const number = normalizeOrderNumber(rawNumber);
  if (!number) return null;
  const [o] = await sql`select * from orders o where o.order_number = ${number} and ${visibleTo(sql, seededOnly)}`;
  if (!o) return null;
  const items = await sql`select * from order_items where order_id = ${o.id} order by gift_group nulls first, id`;
  const stamps: [string, Date | null][] = [
    ["Order created", o.created_at], ["Placed", o.placed_at], ["Packed", o.packed_at], ["Shipped", o.shipped_at],
    ["Delivered", o.delivered_at], ["Cancelled", o.cancelled_at], ["Payment failed", o.payment_failed_at],
  ];
  return {
    number: o.order_number, status: o.status, email: o.email, phone: o.phone,
    recipient: o.ship_recipient, line1: o.ship_line1, line2: o.ship_line2, city: o.ship_city, state: o.ship_state, pin: o.ship_pin,
    paymentMethod: o.payment_method, paymentRef: o.payment_ref ?? null,
    subtotalPaise: Number(o.subtotal_paise), discountPaise: Number(o.discount_paise), deliveryPaise: Number(o.delivery_paise),
    totalPaise: Number(o.total_paise), discountCode: o.discount_code,
    timeline: stamps.filter((s): s is [string, Date] => s[1] !== null).map(([label, at]) => ({ label, at })).sort((a, b) => a.at.getTime() - b.at.getTime()),
    items: items.map((i) => ({
      productName: i.product_name, sizeLabel: i.size_label, unitPaise: Number(i.unit_price_paise), qty: i.qty,
      giftGroup: i.gift_group, giftBoxLabel: i.gift_box_label, giftBoxPaise: i.gift_box_price_paise === null ? null : Number(i.gift_box_price_paise),
      giftBoxNote: i.gift_box_note ?? null,
    })),
  };
}

/** The only moves an admin can make. `pending_payment`, `payment_failed`, `delivered` and `cancelled` have none. */
export const NEXT_STATUS = { placed: "packed", packed: "shipped", shipped: "delivered" } as const;
const STAMP = { packed: "packed_at", shipped: "shipped_at", delivered: "delivered_at" } as const;
export const canCancel = (s: OrderStatus) => s === "placed" || s === "packed";

export type MoveResult = { ok: true } | { ok: false; message: string };

/**
 * Moves an order one step forward, or cancels it. The update only matches while the status is still the one the admin saw,
 * so two admins clicking at once apply it once and the second gets a clear message.
 */
export async function changeOrderStatus(rawNumber: string, from: unknown, to: unknown, sql: Sql = getSql()): Promise<MoveResult> {
  const number = normalizeOrderNumber(rawNumber);
  if (!number) return { ok: false, message: "Order not found." };
  if (to === "cancelled") {
    const r = await cancelOrder(number, "admin", sql);
    if (r.ok) return r;
    return { ok: false, message: r.reason === "not_found" ? "Order not found." : r.reason === "already_cancelled" ? "This order is already cancelled." : "This order can no longer be cancelled." };
  }
  if (typeof from !== "string" || !(from in NEXT_STATUS) || NEXT_STATUS[from as keyof typeof NEXT_STATUS] !== to) {
    return { ok: false, message: "That status change is not allowed." };
  }
  const col = STAMP[to as keyof typeof STAMP];
  const rows = await sql`update orders set status = ${to as string}, ${sql(col)} = now()
    where order_number = ${number} and status = ${from} returning id`;
  if (rows.length === 1) return { ok: true };
  const [now] = await sql`select 1 from orders where order_number = ${number}`;
  return { ok: false, message: now ? "Someone else already changed this order. Reload to see its current status." : "Order not found." };
}
