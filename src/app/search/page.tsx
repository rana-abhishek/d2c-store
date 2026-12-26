import type { Metadata } from "next";
import { FilterLayout } from "@/components/filters/filter-layout";
import { SearchBox } from "@/components/filters/search-box";
import { NothingFound } from "@/components/product/nothing-found";
import { ProductGrid } from "@/components/product/product-card";
import { activeFilterCount, parseShopQuery, toProductFilter, type RawParams } from "@/lib/filters";
import { listCategories, listProducts } from "@/server/catalog";

type Props = { searchParams: Promise<RawParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = parseShopQuery(await searchParams);
  return { title: q ? `Search: ${q} | Kairi Lane` : "Search | Kairi Lane", robots: { index: false, follow: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const parsed = parseShopQuery(await searchParams);
  const categories = await listCategories();
  const query = { ...parsed, category: categories.some((c) => c.slug === parsed.category) ? parsed.category : undefined };
  const products = query.q ? await listProducts(toProductFilter(query)) : [];
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.625rem]">{query.q ? (products.length ? `Results for “${query.q}”` : `Nothing found for “${query.q}”`) : "Search"}</h1>
      <SearchBox id="search-q" defaultValue={query.q} />
      {products.length || (query.q && activeFilterCount(query, true) > 0) ? (
        <FilterLayout action="/search" query={query} categories={categories} count={products.length}>
          {products.length ? (
            <ProductGrid products={products} />
          ) : (
            <NothingFound
              heading="We couldn’t find a match"
              hint="Check the spelling, or try fewer filters."
              categories={categories}
              clearHref={`/search?q=${encodeURIComponent(query.q ?? "")}`}
            />
          )}
        </FilterLayout>
      ) : (
        <NothingFound
          heading={query.q ? "We couldn’t find a match" : "What are you looking for?"}
          hint={query.q ? "Check the spelling, or try one of these instead." : "Type a product name above, or start from a category."}
          categories={categories}
        />
      )}
    </div>
  );
}
