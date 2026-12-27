import Link from "next/link";
import { requireAdmin } from "@/server/admin/guard";
import { listAdminProducts, PRODUCT_STATUSES } from "@/server/admin/products";
import { formatPaise } from "@/lib/money";
import { outlineButton, primaryButton } from "@/components/account/field";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { draft: "Draft", published: "Published", hidden: "Hidden", archived: "Archived" };
const PILL: Record<string, string> = {
  draft: "bg-blush", published: "bg-[#DDEBDD] text-[#1F4A22]", hidden: "bg-[#FDEBC0] text-[#6B4700]", archived: "bg-[#EFE3E7] text-[#5E3A47]",
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; archived?: string; deleted?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await listAdminProducts({ q: sp.q, status: sp.status });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h1 leading-tight lg:text-5xl">Products</h1>
        <Link href="/admin/products/new" className={primaryButton}>Add a product</Link>
      </div>
      {sp.deleted ? <p role="status" className="mt-4 rounded-xl border-[1.5px] border-plum bg-blush px-5 py-3">Product deleted.</p> : null}
      {sp.archived ? <p role="status" className="mt-4 rounded-xl border-[1.5px] border-plum bg-blush px-5 py-3">This product is in past orders, so it was archived instead of deleted. It is off the store and old orders still show it.</p> : null}
      <form method="get" role="search" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="q" className="mb-1 block text-small font-medium">Search by name</label>
          <input id="q" name="q" type="search" defaultValue={sp.q ?? ""} className="min-h-12 w-64 max-w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2" />
        </div>
        <div>
          <label htmlFor="status" className="mb-1 block text-small font-medium">Status</label>
          <select id="status" name="status" defaultValue={sp.status ?? ""} className="min-h-12 rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2">
            <option value="">All</option>
            {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
          </select>
        </div>
        <button type="submit" className={outlineButton}>Search</button>
      </form>
      {rows.length === 0 ? (
        <p className="mt-8 text-muted">No products match.</p>
      ) : (
        <ul className="mt-6 border-t border-rule">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-rule py-3">
              {p.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photoUrl} alt="" className="size-14 rounded-lg object-cover" />
              ) : (
                <span aria-hidden className="size-14 rounded-lg bg-blush" />
              )}
              <div className="min-w-0 flex-1 basis-48">
                <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{p.name}</Link>
                <p className="text-small text-muted">{p.categoryName}{p.minPaise === null ? "" : `, from ${formatPaise(p.minPaise)}`}, {p.stock} in stock</p>
              </div>
              <span className={`rounded-pill px-3.5 py-1 text-small font-medium ${PILL[p.status]}`}>{LABEL[p.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
