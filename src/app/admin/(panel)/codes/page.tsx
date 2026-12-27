import Link from "next/link";
import { primaryButton } from "@/components/account/field";
import { SetActive } from "@/components/admin/codes/set-active";
import { formatPaise } from "@/lib/money";
import { formatDay } from "@/lib/orders";
import { listCodes } from "@/server/admin/codes";
import { requireAdmin } from "@/server/admin/guard";

export const dynamic = "force-dynamic";

export default async function CodesPage() {
  await requireAdmin();
  const codes = await listCodes();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h1 leading-tight lg:text-5xl">Discount codes</h1>
        <Link href="/admin/codes/new" className={primaryButton}>Add code</Link>
      </div>
      {codes.length === 0 ? <p className="mt-6">No codes yet.</p> : (
        <div className="mt-6">
          <div aria-hidden className="hidden border-t border-rule py-3 font-semibold sm:grid sm:grid-cols-[1.2fr_1fr_1fr_.8fr_1.3fr] sm:gap-x-4">
            <span>Code</span><span>Discount</span><span>Minimum order</span><span>Used</span><span>Status</span>
          </div>
          <ul className="border-t border-rule">
            {codes.map((c) => (
              <li key={c.code} className="grid min-h-16 grid-cols-2 items-center gap-x-4 gap-y-1 border-b border-rule py-3 sm:grid-cols-[1.2fr_1fr_1fr_.8fr_1.3fr]">
                <div>
                  <Link href={`/admin/codes/${encodeURIComponent(c.code)}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{c.code}<span className="sr-only">, edit</span></Link>
                  {c.startsAt || c.endsAt ? (
                    <p className="text-small text-muted">{c.startsAt ? `From ${formatDay(c.startsAt)}` : ""}{c.startsAt && c.endsAt ? " " : ""}{c.endsAt ? `Until ${formatDay(c.endsAt)}` : ""}</p>
                  ) : null}
                </div>
                <span className="text-right sm:text-left">{c.kind === "percent" ? `${c.value}% off` : `${formatPaise(c.value)} off`}</span>
                <span>{c.minSubtotalPaise > 0 ? formatPaise(c.minSubtotalPaise) : "None"}</span>
                <span className="text-right sm:text-left">{c.usedCount}{c.maxUses !== null ? ` of ${c.maxUses}` : ""}<span className="sr-only"> used</span></span>
                <div className="col-span-2 sm:col-span-1"><SetActive code={c.code} active={c.active} /></div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
