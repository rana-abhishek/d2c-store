import Link from "next/link";
import type { Category } from "@/server/catalog";

export function NothingFound({ heading, hint, categories, clearHref }: { heading: string; hint: string; categories: Category[]; clearHref?: string }) {
  return (
    <section className="mt-10">
      <h2 className="text-h3">{heading}</h2>
      <p className="mt-2 text-lead">{hint}</p>
      {clearHref ? (
        <p className="mt-4">
          <Link href={clearHref} className="inline-flex min-h-11 items-center underline underline-offset-4">
            Clear filters
          </Link>
        </p>
      ) : null}
      <ul className="mt-6 flex flex-wrap gap-3">
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={`/shop/${c.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-pill border-[1.5px] border-plum px-5 font-semibold hover:bg-plum hover:text-white">
              {c.name}
              <span lang="hi" className="font-normal">
                {c.hindiName}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
