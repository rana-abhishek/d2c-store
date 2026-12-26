import Link from "next/link";
import { ProductGrid } from "@/components/product/product-card";
import type { Product } from "@/server/catalog";

export function Featured({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby="home-featured" className="px-gutter pt-[4.5rem] lg:px-gutter-lg lg:pt-28">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 lg:mb-12">
        <h2 id="home-featured" className="text-h2 leading-[1.1] lg:text-h2-lg">
          On the table this week
        </h2>
        <Link href="/shop" className="inline-flex min-h-11 items-center underline underline-offset-[5px]">
          See all products
        </Link>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
