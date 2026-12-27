import Link from "next/link";
import { outlineButton } from "@/components/account/field";
import { formatDay, STATUS_LABEL } from "@/lib/orders";
import { formatPaise } from "@/lib/money";
import type { OrderSummary } from "@/server/orders/read";

export function StatusBadge({ status }: { status: OrderSummary["status"] }) {
  const bad = status === "cancelled" || status === "payment_failed";
  return (
    <span className={`inline-block rounded-pill px-3 py-1 text-small font-semibold ${bad ? "bg-[#FBE4DF] text-[#7D1710]" : "bg-blush"}`}>{STATUS_LABEL[status]}</span>
  );
}

/** The orders list: one row per order with a link to its page. */
export function OrderList({ orders }: { orders: OrderSummary[] }) {
  return (
    <ul className="border-t border-rule">
      {orders.map((o) => (
        <li key={o.orderNumber} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-rule py-5">
          <div>
            <p className="text-h3">{o.orderNumber}</p>
            <p className="text-muted">
              {formatDay(o.placedAt)}, {formatPaise(o.totalPaise)}
            </p>
          </div>
          <StatusBadge status={o.status} />
          <Link href={`/orders/${o.orderNumber}`} className={`${outlineButton} col-span-2 justify-self-start`}>
            View order<span className="sr-only"> {o.orderNumber}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
