import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { visibleTo } from "./orders";

export const LOW_STOCK = 10;
/** Orders that count as sales: paid for and not cancelled. */
const SOLD = ["placed", "packed", "shipped", "delivered"];
const STATUSES = ["placed", "packed", "shipped", "delivered", "cancelled", "payment_failed"] as const;

export type Overview = {
  todayPaise: number;
  weekPaise: number;
  weekOrders: number;
  byStatus: Record<(typeof STATUSES)[number], number>;
  toPack: { number: string; items: number; totalPaise: number }[];
  lowStock: { product: string; size: string; stock: number }[];
};

/** Read-only numbers for the admin home page. "Today" and "7 days" follow India time. */
export async function getOverview(sql: Sql = getSql(), seededOnly = false): Promise<Overview> {
  const [sales] = await sql`
    select
      coalesce(sum(total_paise) filter (where (placed_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date), 0)::bigint as today,
      coalesce(sum(total_paise), 0)::bigint as week,
      count(*)::int as week_orders
    from orders o
    where ${visibleTo(sql, seededOnly)} and status = any(${SOLD}) and placed_at >= now() - interval '7 days'`;
  const counts = await sql`select status, count(*)::int as n from orders o where ${visibleTo(sql, seededOnly)} group by status`;
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Overview["byStatus"];
  for (const c of counts) if (c.status in byStatus) byStatus[c.status as keyof typeof byStatus] = c.n;
  const toPack = await sql`
    select o.order_number, o.total_paise,
      coalesce((select sum(qty) from order_items i where i.order_id = o.id), 0)::int as items
    from orders o where ${visibleTo(sql, seededOnly)} and o.status = 'placed' order by o.placed_at asc limit 5`;
  const low = await sql`
    select p.name as product, s.label as size, s.stock
    from product_sizes s join products p on p.id = s.product_id and p.status in ('published', 'hidden', 'draft')
    where s.active and s.stock <= ${LOW_STOCK}
    order by s.stock asc, p.name asc limit 10`;
  return {
    todayPaise: Number(sales?.today ?? 0),
    weekPaise: Number(sales?.week ?? 0),
    weekOrders: Number(sales?.week_orders ?? 0),
    byStatus,
    toPack: toPack.map((r) => ({ number: r.order_number, items: r.items, totalPaise: Number(r.total_paise) })),
    lowStock: low.map((r) => ({ product: r.product, size: r.size, stock: r.stock })),
  };
}
