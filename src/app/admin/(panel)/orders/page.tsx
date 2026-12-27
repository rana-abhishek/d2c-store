import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { formatDayTime, STATUS_LABEL } from "@/lib/orders";
import { requireAdmin } from "@/server/admin/guard";
import { isListStatus, listOrders, LIST_STATUSES } from "@/server/admin/orders";
import { outlineButton } from "@/components/account/field";

export const dynamic = "force-dynamic";

type Params = { status?: string | string[]; q?: string | string[]; page?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = isListStatus(one(sp.status)) ? one(sp.status) : "";
  const q = one(sp.q).slice(0, 40);
  const list = await listOrders({ status, q, page: Number(one(sp.page)) });
  const href = (page: number) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (q) p.set("q", q);
    if (page > 1) p.set("page", String(page));
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Orders</h1>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-4" role="search">
        <div>
          <label htmlFor="q" className="mb-1.5 block font-medium">Order number or phone</label>
          <input id="q" name="q" defaultValue={q} maxLength={40} className="min-h-12 w-full min-w-64 rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5" />
        </div>
        <div>
          <label htmlFor="status" className="mb-1.5 block font-medium">Status</label>
          <select id="status" name="status" defaultValue={status} className="min-h-12 rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5">
            <option value="">All</option>
            {LIST_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <button type="submit" className={outlineButton}>Search</button>
      </form>

      <p className="mt-6 text-muted" role="status">{list.total} {list.total === 1 ? "order" : "orders"}</p>
      {list.rows.length === 0 ? (
        <p className="mt-3">No orders match.</p>
      ) : (
        <ul className="mt-3 border-t border-rule">
          {list.rows.map((r) => (
            <li key={r.number} className="border-b border-rule">
              <Link href={`/admin/orders/${r.number}`} className="grid min-h-14 grid-cols-2 items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[8rem_1fr_5rem_7rem_8rem_10rem]">
                <b className="font-semibold underline underline-offset-4">{r.number}</b>
                <span className="sm:order-none">{r.recipient}</span>
                <span>{r.items} {r.items === 1 ? "item" : "items"}</span>
                <span>{formatPaise(r.totalPaise)}</span>
                <span className="font-medium">{STATUS_LABEL[r.status]}</span>
                <span className="text-small text-muted">{formatDayTime(r.placedAt ?? r.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {list.pages > 1 ? (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
          {list.page > 1 ? <Link href={href(list.page - 1)} className={outlineButton}>Previous</Link> : null}
          <span>Page {list.page} of {list.pages}</span>
          {list.page < list.pages ? <Link href={href(list.page + 1)} className={outlineButton}>Next</Link> : null}
        </nav>
      ) : null}
    </>
  );
}
