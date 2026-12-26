import { MAX_QUERY_LENGTH } from "@/lib/filters";

export function SearchBox({ id, defaultValue = "", placeholder = "Search pickles, spices, snacks" }: { id: string; defaultValue?: string; placeholder?: string }) {
  return (
    <form action="/search" method="get" role="search" aria-label="Search products" className="mt-5 flex max-w-xl gap-2">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        maxLength={MAX_QUERY_LENGTH}
        placeholder={placeholder}
        className="min-h-11 min-w-0 flex-1 rounded-pill border-[1.5px] border-[#b995a2] px-6 placeholder:text-muted"
      />
      <button type="submit" className="min-h-11 rounded-pill bg-saffron px-5 font-semibold text-plum">
        Search
      </button>
    </form>
  );
}
