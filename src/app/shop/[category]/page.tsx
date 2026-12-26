import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilterLayout } from "@/components/filters/filter-layout";
import { NothingFound } from "@/components/product/nothing-found";
import { ProductGrid } from "@/components/product/product-card";
import { parseShopQuery, toProductFilter, type RawParams } from "@/lib/filters";
import { listCategories, listProducts } from "@/server/catalog";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<RawParams> };

async function findCategory(slug: string) {
  const categories = await listCategories();
  return { categories, category: categories.find((c) => c.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await findCategory((await params).category);
  return { title: category ? `${category.name} | Kairi Lane` : "Not found | Kairi Lane", robots: { index: false, follow: false } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { categories, category } = await findCategory((await params).category);
  if (!category) notFound();
  const query = { ...parseShopQuery(await searchParams), q: "", category: category.slug };
  const products = await listProducts(toProductFilter(query));
  const action = `/shop/${category.slug}`;
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="flex flex-wrap items-baseline gap-x-5 text-[2.5rem] leading-tight lg:text-[3.625rem]">
        {category.name}
        <span lang="hi" className="text-[1.75rem] text-muted lg:text-[2.375rem]">
          {category.hindiName}
        </span>
      </h1>
      <FilterLayout action={action} query={query} count={products.length}>
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <NothingFound
            heading={`No ${category.name.toLowerCase()} match these filters`}
            hint="Try fewer filters, or look at another category."
            categories={categories.filter((c) => c.slug !== category.slug)}
            clearHref={action}
          />
        )}
      </FilterLayout>
    </div>
  );
}
