import { notFound } from "next/navigation";
import { CodeForm } from "@/components/admin/codes/code-form";
import { getCode } from "@/server/admin/codes";
import { requireAdmin } from "@/server/admin/guard";

export const dynamic = "force-dynamic";

const ymd = (d: Date | null) => (d ? new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : "");
const rupees = (p: number) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2));

export default async function EditCodePage({ params }: { params: Promise<{ code: string }> }) {
  await requireAdmin();
  let raw: string;
  try {
    raw = decodeURIComponent((await params).code);
  } catch {
    notFound();
  }
  const c = await getCode(raw);
  if (!c) notFound();
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Edit {c.code}</h1>
      <p className="mt-2 text-muted">Used {c.usedCount} {c.usedCount === 1 ? "time" : "times"}. This count cannot be edited.</p>
      <CodeForm
        editing={c.code}
        initial={{
          kind: c.kind, value: c.kind === "percent" ? String(c.value) : rupees(c.value),
          minSubtotal: c.minSubtotalPaise ? rupees(c.minSubtotalPaise) : "", startsAt: ymd(c.startsAt), endsAt: ymd(c.endsAt),
          maxUses: c.maxUses === null ? "" : String(c.maxUses), active: c.active ? "on" : "off",
        }}
      />
    </>
  );
}
