import { activeFilterCount, type ShopQuery } from "@/lib/filters";
import type { Category } from "@/server/catalog";
import { FilterForm } from "./filter-form";
import { FilterSheet } from "./filter-sheet";

/** Filters on the left (laptop) or in a sheet (phone), results on the right. Without JavaScript the phone gets the plain form. */
export function FilterLayout({
  action,
  query,
  categories,
  count,
  children,
}: {
  action: string;
  query: ShopQuery;
  categories?: Category[];
  count: number;
  children: React.ReactNode;
}) {
  const active = activeFilterCount(query, Boolean(categories));
  return (
    <div className="mt-6 grid gap-6 lg:mt-11 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-16">
      <aside className="hidden lg:block">
        <FilterForm idPrefix="side" action={action} query={query} categories={categories} />
      </aside>
      <div>
        <div className="mb-5 flex items-center justify-between">
          <p role="status">
            {count} {count === 1 ? "product" : "products"}
          </p>
          <FilterSheet count={active}>
            <FilterForm idPrefix="sheet" action={action} query={query} categories={categories} />
          </FilterSheet>
        </div>
        <noscript>
          <div className="mb-6 lg:hidden">
            <FilterForm idPrefix="plain" action={action} query={query} categories={categories} />
          </div>
        </noscript>
        {children}
      </div>
    </div>
  );
}
