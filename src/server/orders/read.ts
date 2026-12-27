import "server-only";
import type { Row, Sql } from "postgres";
import { lastTenDigits, normalizeOrderNumber, type OrderStatus } from "@/lib/orders";
import { getSql } from "../db";

export type OrderSummary = { orderNumber: string; status: OrderStatus; placedAt: Date; totalPaise: number };

export type OrderLine = { productName: string; sizeLabel: string; qty: number; unitPricePaise: number };
export type OrderGiftBox = { group: number; label: string; pricePaise: number; jars: OrderLine[] };

export type OrderDetail = {
  orderNumber: string;
  status: OrderStatus;
  recipient: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pin: string;
  paymentMethod: "upi" | "card" | "netbanking" | "cod";
  subtotalPaise: number;
  discountPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  discountCode: string | null;
  placedAt: Date | null;
  packedAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  paymentFailedAt: Date | null;
  lines: OrderLine[];
  boxes: OrderGiftBox[];
};

/** A shopper's orders, newest first. Orders still waiting for payment are not shown. */
export async function listOrders(shopperId: string, limit = 50, sql: Sql = getSql()): Promise<OrderSummary[]> {
  const rows = await sql`
    select order_number, status, coalesce(placed_at, created_at) as at, total_paise
    from orders
    where shopper_id = ${shopperId} and status <> 'pending_payment'
    order by created_at desc, id desc
    limit ${limit}`;
  return rows.map((r) => ({ orderNumber: r.order_number, status: r.status, placedAt: r.at, totalPaise: Number(r.total_paise) }));
}

async function loadDetail(query: () => PromiseLike<readonly Row[]>, sql: Sql): Promise<OrderDetail | null> {
  const [o] = await query();
  if (!o) return null;
  const items = await sql`
    select product_name, size_label, qty, unit_price_paise, gift_group, gift_box_label, gift_box_price_paise
    from order_items where order_id = ${o.id} order by id`;
  const lines: OrderLine[] = [];
  const boxes = new Map<number, OrderGiftBox>();
  for (const i of items) {
    const line: OrderLine = { productName: i.product_name, sizeLabel: i.size_label, qty: i.qty, unitPricePaise: Number(i.unit_price_paise) };
    if (i.gift_group == null) {
      lines.push(line);
      continue;
    }
    const box: OrderGiftBox = boxes.get(i.gift_group) ?? { group: i.gift_group, label: "Gift box", pricePaise: 0, jars: [] };
    if (i.gift_box_label) box.label = i.gift_box_label;
    if (i.gift_box_price_paise != null) box.pricePaise = Number(i.gift_box_price_paise);
    box.jars.push(line);
    boxes.set(i.gift_group, box);
  }
  return {
    orderNumber: o.order_number,
    status: o.status,
    recipient: o.ship_recipient,
    line1: o.ship_line1,
    line2: o.ship_line2,
    city: o.ship_city,
    state: o.ship_state,
    pin: o.ship_pin,
    paymentMethod: o.payment_method,
    // Straight from the order row, never recomputed.
    subtotalPaise: Number(o.subtotal_paise),
    discountPaise: Number(o.discount_paise),
    deliveryPaise: Number(o.delivery_paise),
    totalPaise: Number(o.total_paise),
    discountCode: o.discount_code,
    placedAt: o.placed_at,
    packedAt: o.packed_at,
    shippedAt: o.shipped_at,
    deliveredAt: o.delivered_at,
    cancelledAt: o.cancelled_at,
    paymentFailedAt: o.payment_failed_at,
    lines,
    boxes: [...boxes.values()].sort((a, b) => a.group - b.group),
  };
}

/** One order, only when it belongs to this shopper. Someone else's order looks the same as a missing one. */
export async function getShopperOrder(shopperId: string, orderNumber: string, sql: Sql = getSql()): Promise<OrderDetail | null> {
  const number = normalizeOrderNumber(orderNumber);
  if (!number) return null;
  return loadDetail(() => sql`select * from orders where order_number = ${number} and shopper_id = ${shopperId} and status <> 'pending_payment'`, sql);
}

/**
 * One order by number. Callers must already have checked the right to see it (find-an-order cookie).
 * Never call this with a number taken straight from the URL without that check.
 */
export async function getOrderByNumber(orderNumber: string, sql: Sql = getSql()): Promise<OrderDetail | null> {
  const number = normalizeOrderNumber(orderNumber);
  if (!number) return null;
  return loadDetail(() => sql`select * from orders where order_number = ${number} and status <> 'pending_payment'`, sql);
}

/** Order number + phone. Only the last 10 digits of the phone count. Returns the clean order number, or null for any mismatch. */
export async function findOrder(orderNumber: unknown, phone: unknown, sql: Sql = getSql()): Promise<string | null> {
  const number = normalizeOrderNumber(orderNumber);
  const digits = lastTenDigits(phone);
  if (!number || !digits) return null;
  const [row] = await sql`select phone from orders where order_number = ${number} and status <> 'pending_payment'`;
  return row && lastTenDigits(row.phone) === digits ? number : null;
}
