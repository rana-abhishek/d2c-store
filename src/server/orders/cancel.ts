import "server-only";
import type { Sql } from "postgres";
import { normalizeOrderNumber } from "@/lib/orders";
import { getSql } from "../db";

export type CancelResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "packed" | "already_cancelled" | "not_cancellable" };

/**
 * Cancels an order that is still `placed`. In one transaction: lock the order row, re-check the status, mark it cancelled,
 * put each item's quantity back on its size, and give the discount code its use back (never below 0).
 * Two cancels at the same moment queue on the row lock, and the second sees `cancelled`, so stock is restored once.
 *
 * `by` says who is asking: a shopper must own the order. `visitor` means the caller already holds a valid find-an-order cookie for it.
 * `admin` (the caller already passed `requireAdmin()`) may also cancel a `packed` order, but nothing from `shipped` on.
 */
export async function cancelOrder(orderNumber: string, by: { shopperId: string } | "visitor" | "admin", sql: Sql = getSql()): Promise<CancelResult> {
  const number = normalizeOrderNumber(orderNumber);
  if (!number) return { ok: false, reason: "not_found" };
  return sql.begin(async (tx): Promise<CancelResult> => {
    const sx = tx as unknown as Sql;
    const [o] = await sx`select id, status, shopper_id, discount_code from orders where order_number = ${number} for update`;
    if (!o || (by !== "visitor" && by !== "admin" && String(o.shopper_id) !== by.shopperId)) return { ok: false, reason: "not_found" };
    if (o.status === "cancelled") return { ok: false, reason: "already_cancelled" };
    if ((o.status === "packed" && by !== "admin") || o.status === "shipped" || o.status === "delivered") return { ok: false, reason: "packed" };
    if (o.status !== "placed" && o.status !== "packed") return { ok: false, reason: "not_cancellable" };
    await sx`update orders set status = 'cancelled', cancelled_at = now() where id = ${o.id}`;
    // Seeded `SM-` orders never took stock or a code use, so there is nothing to give back.
    if (number.startsWith("SM-")) return { ok: true };
    await sx`
      update product_sizes s set stock = s.stock + q.qty
      from (select size_id, sum(qty)::int as qty from order_items where order_id = ${o.id} group by size_id) q
      where s.id = q.size_id`;
    if (o.discount_code) {
      await sx`update discount_codes set used_count = greatest(used_count - 1, 0) where code = upper(${o.discount_code})`;
    }
    return { ok: true };
  }) as Promise<CancelResult>;
}
