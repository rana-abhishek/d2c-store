import { connection } from "next/server";
import { Hero } from "@/components/home/hero";
import { CategoryTiles } from "@/components/home/category-tiles";
import { Featured } from "@/components/home/featured";
import { DeliveryBand, GiftBand, Story } from "@/components/home/bands";
import { getFreeDeliveryMinPaise } from "@/server/settings";
import { listCategoriesOnce, listProducts } from "@/server/catalog";

/** Shown in this order when they exist; otherwise the first products in the catalogue fill the row. */
const FEATURED = ["raw-mango-pickle", "stuffed-red-chilli-pickle", "sweet-mango-chutney", "ground-turmeric"];

export default async function Home() {
  await connection(); // read the live catalogue per request, never baked in at build time
  const [categories, products, freeAbove] = await Promise.all([listCategoriesOnce(), listProducts(), getFreeDeliveryMinPaise()]);
  const picked = FEATURED.flatMap((slug) => products.filter((p) => p.slug === slug));
  const featured = [...picked, ...products.filter((p) => !picked.includes(p))].slice(0, 4);
  return (
    <>
      <Hero href={products.some((p) => p.slug === "raw-mango-pickle") ? "/shop/pickles/raw-mango-pickle" : "/shop"} />
      <Featured products={featured} />
      <CategoryTiles categories={categories} />
      <GiftBand />
      <Story />
      <DeliveryBand freeAbovePaise={freeAbove} />
    </>
  );
}
