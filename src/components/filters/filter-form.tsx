import Link from "next/link";
import { SPICE_LABELS, type ShopQuery } from "@/lib/filters";
import type { Category } from "@/server/catalog";

const optionRow = "relative flex min-h-11 items-center gap-3 pl-1";
// The real input covers the whole row, so the tap target is the row (44px high).
const radio =
  "peer absolute inset-0 size-full cursor-pointer appearance-none rounded-lg";
const dot =
  "grid size-5 shrink-0 place-items-center rounded-full border-2 border-plum after:size-2.5 after:scale-0 after:rounded-full after:bg-plum after:content-[''] peer-checked:after:scale-100 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-plum motion-safe:after:transition-transform";
const heading = "mb-1 mt-6 text-[1.1875rem] font-semibold first:mt-0";

/**
 * A plain GET form: it works without JavaScript and keeps the filters in the URL.
 * `categories` is only passed on pages where the category can be changed.
 */
export function FilterForm({
  idPrefix,
  action,
  query,
  categories,
}: {
  idPrefix: string;
  action: string;
  query: ShopQuery;
  categories?: Category[];
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <form action={action} method="get" aria-label="Filters">
      {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
      {categories ? (
        <fieldset>
          <legend className={heading}>Category</legend>
          <label className={optionRow}>
            <input
              type="radio"
              name="category"
              value=""
              defaultChecked={!query.category}
              className={radio}
            />
            <span aria-hidden="true" className={dot} />
            All
          </label>
          {categories.map((c) => (
            <label key={c.id} className={optionRow}>
              <input
                type="radio"
                name="category"
                value={c.slug}
                defaultChecked={query.category === c.slug}
                className={radio}
              />
              <span aria-hidden="true" className={dot} />
              {c.name}
            </label>
          ))}
        </fieldset>
      ) : null}
      <fieldset>
        <legend className={heading}>Spice level</legend>
        <label className={optionRow}>
          <input
            type="radio"
            name="spice"
            value=""
            defaultChecked={query.spice === undefined}
            className={radio}
          />
          <span aria-hidden="true" className={dot} />
          Any
        </label>
        {SPICE_LABELS.map((label, level) => (
          <label key={label} className={optionRow}>
            <input
              type="radio"
              name="spice"
              value={level}
              defaultChecked={query.spice === level}
              className={radio}
            />
            <span aria-hidden="true" className={dot} />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className={heading}>Price (₹)</legend>
        <div className="flex items-end gap-3">
          <div>
            <label
              htmlFor={id("min")}
              className="flex min-h-11 items-center text-small"
            >
              From
            </label>
            <input
              id={id("min")}
              name="min"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={query.min}
              className="block min-h-11 w-full rounded-lg border-[1.5px] border-[#b995a2] px-3"
            />
          </div>
          <div>
            <label
              htmlFor={id("max")}
              className="flex min-h-11 items-center text-small"
            >
              To
            </label>
            <input
              id={id("max")}
              name="max"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={query.max}
              className="block min-h-11 w-full rounded-lg border-[1.5px] border-[#b995a2] px-3"
            />
          </div>
        </div>
      </fieldset>
      <button
        type="submit"
        className="mt-6 flex min-h-11 w-full items-center justify-center rounded-pill bg-saffron px-5 font-semibold text-plum"
      >
        Show products
      </button>
      <p className="mt-2 text-center">
        <Link
          href={query.q ? `${action}?q=${encodeURIComponent(query.q)}` : action}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Clear filters
        </Link>
      </p>
    </form>
  );
}
