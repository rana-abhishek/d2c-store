import type { Metadata } from "next";
import { FilterLayout } from "@/components/filters/filter-layout";
import { SearchBox } from "@/components/filters/search-box";
import { NothingFound } from "@/components/product/nothing-found";
import { ProductGrid } from "@/components/product/product-card";
import { parseShopQuery, toProductFilter, type RawParams } from "@/lib/filters";
import { listCategories, listProducts } from "@/server/catalog";

export const metadata: Metadata = { title: "Shop | Kairi Lane", robots: { index: false, follow: false } };

export default async function ShopPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const parsed = parseShopQuery(await searchParams);
  const categories = await listCategories();
  // A category that does not exist (or is hidden) is ignored rather than shown as an empty shop.
  const query = { ...parsed, q: "", category: categories.some((c) => c.slug === parsed.category) ? parsed.category : undefined };
  const products = await listProducts(toProductFilter(query));
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.625rem]">Shop everything</h1>
      <SearchBox id="shop-search" />
      <FilterLayout action="/shop" query={query} categories={categories} count={products.length}>
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <NothingFound heading="No products match these filters" hint="Try fewer filters, or pick a category." categories={categories} clearHref="/shop" />
        )}
      </FilterLayout>
    </div>
  );
}
