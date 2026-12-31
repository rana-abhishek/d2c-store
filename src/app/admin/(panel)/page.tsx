import { requireAdmin } from "@/server/admin/guard";
import { getOverview } from "@/server/admin/overview";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

const STATUS_LABEL = {
  placed: "To pack",
  packed: "Packed",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  payment_failed: "Payment failed",
} as const;

export default async function OverviewPage() {
  const admin = await requireAdmin();
  const o = await getOverview(undefined, admin.role === "viewer");
  const stat = "font-display text-4xl leading-tight lg:text-5xl";
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Overview</h1>
      <dl className="mt-8 grid gap-6 border-b border-rule pb-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col-reverse">
          <dt>Sales today</dt>
          <dd className={stat}>{formatPaise(o.todayPaise)}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt>Sales, last 7 days</dt>
          <dd className={stat}>{formatPaise(o.weekPaise)}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt>Orders, last 7 days</dt>
          <dd className={stat}>{o.weekOrders}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt>Orders to pack</dt>
          <dd className={stat}>{o.byStatus.placed}</dd>
        </div>
      </dl>

      <div className="mt-9 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="pack">
          <h2 id="pack" className="text-h3">Pack these next</h2>
          {o.toPack.length === 0 ? (
            <p className="mt-3 text-muted">Nothing waiting to be packed.</p>
          ) : (
            <ul className="mt-3 border-t border-rule">
              {o.toPack.map((r) => (
                <li key={r.number} className="flex min-h-14 items-center justify-between gap-4 border-b border-rule py-2">
                  <b className="font-semibold">{r.number}</b>
                  <span>{r.items} {r.items === 1 ? "item" : "items"}</span>
                  <span>{formatPaise(r.totalPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="low">
          <h2 id="low" className="text-h3">Running low</h2>
          {o.lowStock.length === 0 ? (
            <p className="mt-3 text-muted">Every size has plenty in stock.</p>
          ) : (
            <ul className="mt-3 border-t border-rule">
              {o.lowStock.map((r) => (
                <li key={`${r.product}-${r.size}`} className="flex min-h-14 items-center justify-between gap-4 border-b border-rule py-2">
                  <span><b className="font-semibold">{r.product}</b>, {r.size}</span>
                  <span className={`rounded-pill px-3.5 py-1 text-small font-medium ${r.stock === 0 ? "bg-[#EFE3E7] text-[#5E3A47]" : "bg-[#FDEBC0] text-[#6B4700]"}`}>
                    {r.stock === 0 ? "Sold out" : `${r.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="status" className="mt-10">
        <h2 id="status" className="text-h3">Orders by status</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 border-t border-rule sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
            <div key={s} className="flex flex-col-reverse py-3">
              <dt className="text-small">{STATUS_LABEL[s]}</dt>
              <dd className="font-display text-3xl">{o.byStatus[s]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
