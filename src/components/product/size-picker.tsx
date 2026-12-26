import Link from "next/link";
import { formatPaise } from "@/lib/money";
import type { ProductSize } from "@/server/catalog";

/** Plain links to `?size=<id>`, so choosing a size works without JavaScript. */
export function SizePicker({ sizes, selectedId, basePath }: { sizes: ProductSize[]; selectedId: string | undefined; basePath: string }) {
  const base = "flex min-h-14 flex-col justify-center rounded-[10px] border-[1.5px] px-4 py-2";
  return (
    <ul aria-label="Pack size" className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {sizes.map((s) => {
        const out = s.stock <= 0;
        const selected = s.id === selectedId;
        const inner = (
          <>
            <b className="font-semibold">{s.label}</b>
            <span>{formatPaise(s.pricePaise)}</span>
            {out ? <span className="text-small font-semibold">Sold out</span> : s.stock <= 5 ? <span className="text-small">Only {s.stock} left</span> : null}
          </>
        );
        return (
          <li key={s.id} className="flex">
            {out ? (
              <span
                aria-disabled="true"
                aria-current={selected ? "true" : undefined}
                className={`${base} w-full bg-blush text-muted ${selected ? "border-[2.5px] border-plum" : "border-rule"}`}
              >
                {inner}
              </span>
            ) : (
              <Link
                href={`${basePath}?size=${s.id}`}
                scroll={false}
                aria-current={selected ? "true" : undefined}
                className={`${base} w-full ${selected ? "border-[2.5px] border-plum bg-blush" : "border-muted hover:bg-blush"}`}
              >
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
