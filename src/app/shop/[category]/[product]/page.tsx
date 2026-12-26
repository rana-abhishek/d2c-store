import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PinCheck, PinCheckFallback } from "@/components/product/pin-check";
import { PackArt } from "@/components/product/pack-art";
import { pickSize } from "@/components/product/pick-size";
import { SizePicker } from "@/components/product/size-picker";
import { SpiceLevel } from "@/components/product/product-card";
import { productJsonLd, safeJson } from "@/components/product/json-ld";
import { formatPaise } from "@/lib/money";
import { absoluteUrl } from "@/lib/site-url";
import { SPICE_LABELS, type RawParams } from "@/lib/filters";
import { getProductBySlug } from "@/server/catalog";

type Props = { params: Promise<{ category: string; product: string }>; searchParams: Promise<RawParams> };

/** A product only exists under its own category's URL. Cached so metadata and page share one query. */
const load = cache(async (category: string, slug: string) => {
  const product = await getProductBySlug(slug);
  return product && product.categorySlug === category ? product : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, product: slug } = await params;
  const product = await load(category, slug);
  if (!product) return { title: "Not found | Kairi Lane", robots: { index: false, follow: false } };
  return { title: `${product.name} | Kairi Lane`, description: product.shortLine, robots: { index: false, follow: false } };
}

const details = (p: NonNullable<Awaited<ReturnType<typeof load>>>) =>
  [
    ["Ingredients", p.ingredients],
    ["Allergens", p.allergens],
    ["Shelf life", p.shelfLife],
    ["Storage", p.storage],
  ] as const;

export default async function ProductPage({ params, searchParams }: Props) {
  const { category, product: slug } = await params;
  const product = await load(category, slug);
  if (!product) notFound();
  const size = pickSize(product.sizes, (await searchParams).size);
  const basePath = `/shop/${product.categorySlug}/${product.slug}`;
  const soldOut = !size || size.stock <= 0;
  return (
    <div className="px-gutter py-6 lg:px-gutter-lg lg:py-12">
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-x-2 text-small">
        <Link href="/shop" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/shop/${product.categorySlug}`} className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4">
          {product.categoryName}
        </Link>
      </nav>
      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-[76px]">
        <div className="grid aspect-[4/5] place-items-center bg-blush lg:aspect-auto lg:h-[640px]">
          {product.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin photos come from an external blob store, not configured for next/image
            <img src={product.photoUrl} alt={product.name} className="size-full object-cover" />
          ) : (
            <PackArt art={product.packArt} className="h-[75%] w-auto" />
          )}
        </div>
        <div>
          <h1 className="text-[2.5rem] leading-tight lg:text-[3.625rem]">{product.name}</h1>
          <p className="mt-3 text-lead">{product.shortLine}</p>
          <p className="mt-3">
            <SpiceLevel level={product.spiceLevel} />
          </p>
          {size ? (
            <>
              <p className="mb-1.5 mt-5 text-[2.125rem] font-semibold leading-tight">{formatPaise(size.pricePaise)}</p>
              <p className="text-small text-muted">Includes GST</p>
              <h2 className="mt-6 font-sans text-body font-semibold">Pack size</h2>
              <SizePicker sizes={product.sizes} selectedId={size.id} basePath={basePath} />
            </>
          ) : null}
          <div className="mt-6">
            {/* Cart arrives in stage 3: focusable but inert, with the reason in the text. */}
            <button
              type="button"
              aria-disabled="true"
              aria-describedby="cart-note"
              className="flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-pill bg-saffron px-8 font-semibold text-plum opacity-60"
            >
              {soldOut ? "Sold out" : "Add to cart"}
            </button>
            <p id="cart-note" className="mt-3 rounded-lg bg-blush px-5 py-4 text-small">
              {soldOut ? "This size is sold out. Try another size." : "The cart is not open yet, so nothing can be added for now."}
            </p>
          </div>
          <Suspense fallback={<PinCheckFallback />}>
            <PinCheck />
          </Suspense>
          <p className="mt-8">{product.description}</p>
          <dl className="mt-8 border-t border-rule">
            {details(product).map(([k, v]) => (
              <div key={k} className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[9.5rem_1fr] sm:gap-4">
                <dt className="font-semibold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            <div className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[9.5rem_1fr] sm:gap-4">
              <dt className="font-semibold">Spice level</dt>
              <dd>{SPICE_LABELS[Math.min(3, Math.max(0, product.spiceLevel))]}</dd>
            </div>
          </dl>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(productJsonLd(product, absoluteUrl(basePath))) }} />
    </div>
  );
}
