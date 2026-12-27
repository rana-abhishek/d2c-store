import Link from "next/link";
import { requireAdmin } from "@/server/admin/guard";
import { listAdminCategories } from "@/server/admin/categories";
import { ConfirmAction } from "@/components/admin/products/confirm-action";
import { primaryButton } from "@/components/account/field";
import { categoryStatusAction, moveCategoryAction } from "./actions";

export const dynamic = "force-dynamic";

const LABEL = { visible: "On", hidden: "Off", archived: "Archived" } as const;
const plural = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  await requireAdmin();
  const rows = await listAdminCategories();
  const added = (await searchParams).added;
  const active = rows.filter((c) => c.status !== "archived");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h1 leading-tight lg:text-5xl">Categories</h1>
        <Link href="/admin/categories/new" className={primaryButton}>Add a category</Link>
      </div>
      {added ? <p role="status" className="mt-4 rounded-xl border-[1.5px] border-plum bg-blush px-5 py-3">Category added.</p> : null}
      <ul className="mt-6 border-t border-rule">
        {rows.map((c) => {
          const pos = active.findIndex((a) => a.id === c.id);
          return (
            <li key={c.id} className="flex flex-wrap items-start gap-x-5 gap-y-3 border-b border-rule py-3">
              <div className="min-w-0 flex-1 basis-56">
                <Link href={`/admin/categories/${c.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{c.name}</Link>
                <p className="text-small text-muted">{plural(c.products)}, {c.live} on the store · {LABEL[c.status]}</p>
              </div>
              <div className="flex flex-wrap items-start gap-3">
                {c.status !== "archived" ? (
                  <>
                    <ConfirmAction ask={false} label={`Move ${c.name} up`} title="" message="" confirmLabel="" action={moveCategoryAction.bind(null, c.id, "up")} />
                    <ConfirmAction ask={false} label={`Move ${c.name} down`} title="" message="" confirmLabel="" action={moveCategoryAction.bind(null, c.id, "down")} />
                  </>
                ) : null}
                {c.status === "visible" ? (
                  <ConfirmAction label={`Turn off ${c.name}`} title={`Turn off ${c.name}?`} message={`${plural(c.live)} will leave the store at once. They stay in your product list and come back when you turn it on.`} confirmLabel="Turn off" action={categoryStatusAction.bind(null, c.id, "hidden")} />
                ) : (
                  <ConfirmAction ask={false} label={`Turn on ${c.name}`} title="" message="" confirmLabel="" action={categoryStatusAction.bind(null, c.id, "visible")} />
                )}
                {c.status !== "archived" ? (
                  <ConfirmAction danger label={`Archive ${c.name}`} title={`Archive ${c.name}?`} message={`${plural(c.live)} will leave the store at once. The category is kept so past orders and products stay intact.`} confirmLabel="Archive" action={categoryStatusAction.bind(null, c.id, "archived")} />
                ) : null}
              </div>
              {pos < 0 ? null : <span className="sr-only">Position {pos + 1} of {active.length}</span>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
