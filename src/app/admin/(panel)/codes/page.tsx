import Link from "next/link";
import { primaryButton } from "@/components/account/field";
import { SetActive } from "@/components/admin/codes/set-active";
import { formatPaiseExact } from "@/lib/money";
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
        <Link href="/admin/codes/new" className={primaryButton}>Add a code</Link>
      </div>
      {codes.length === 0 ? <p className="mt-6">No codes yet.</p> : (
        <ul className="mt-6 border-t border-rule">
          {codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-rule py-3">
              <div>
                <Link href={`/admin/codes/${encodeURIComponent(c.code)}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{c.code}</Link>
                <p className="text-small text-muted">
                  {c.kind === "percent" ? `${c.value}% off` : `${formatPaiseExact(c.value)} off`}
                  {c.minSubtotalPaise > 0 ? `, min ${formatPaiseExact(c.minSubtotalPaise)}` : ""}
                  {c.startsAt ? `, from ${formatDay(c.startsAt)}` : ""}{c.endsAt ? `, until ${formatDay(c.endsAt)}` : ""}
                </p>
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 sm:w-auto sm:gap-x-6">
                <span>{c.usedCount} {c.maxUses !== null ? `of ${c.maxUses} ` : ""}used</span>
                <SetActive code={c.code} active={c.active} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
