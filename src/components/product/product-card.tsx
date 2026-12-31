import Link from "next/link";
import { SPICE_LABELS } from "@/lib/filters";
import { formatPaise } from "@/lib/money";
import { googleEnabled } from "@/server/auth/google";
import { AddToCart } from "@/components/cart/add-to-cart";
import { MAX_QTY } from "@/lib/cart";
import type { Product } from "@/server/catalog";
import { PackArt } from "./pack-art";
import { pickSize } from "./pick-size";

/** Lowest price among sizes that are in stock, or null when nothing can be bought. */
export function fromPricePaise(product: Pick<Product, "sizes">): number | null {
  const prices = product.sizes.filter((s) => s.stock > 0).map((s) => s.pricePaise);
  return prices.length ? Math.min(...prices) : null;
}

export function SpiceLevel({ level }: { level: number }) {
  const n = Math.min(3, Math.max(0, Math.trunc(level)));
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {[1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 24 24" width="14" height="14" className={i <= n ? "text-plum" : "text-rule"} fill="currentColor" focusable="false">
            <path d="M19 3c-1 0-2 .5-2.5 1.5C13 4 9 6 6 11c-2 3.5-3 7-2.5 9.5 2.5-.5 6-2 9-5 4-4 5-8 4-11 .8 0 1.5-.5 1.5-1.5z" />
          </svg>
        ))}
      </span>
      <span>{SPICE_LABELS[n]}</span>
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const from = fromPricePaise(product);
  const size = pickSize(product.sizes, undefined);
  const href = `/shop/${product.categorySlug}/${product.slug}`;
  return (
    <li className="flex flex-col">
      <Link href={href} prefetch={false} className="block" aria-hidden="true" tabIndex={-1}>
        <div className="grid aspect-[4/5] place-items-center bg-blush">
          {product.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin photos come from an external blob store, not configured for next/image
            <img src={product.photoUrl} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <PackArt art={product.packArt} className="h-[78%] w-auto" />
          )}
        </div>
      </Link>
      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 className="flex text-lg leading-snug">
          <Link href={href} prefetch={false} className="flex min-h-11 min-w-11 items-center hover:underline">
            {product.name}
          </Link>
        </h2>
        <span className="whitespace-nowrap font-medium">{from === null ? "Sold out" : `from ${formatPaise(from)}`}</span>
      </div>
      <p className="mt-1 text-small text-muted">{product.shortLine}</p>
      <p className="mb-4 mt-1 text-small">
        <SpiceLevel level={product.spiceLevel} />
      </p>
      {from === null || !size || size.stock <= 0 ? (
        <span className="mt-auto flex min-h-11 items-center justify-center rounded-pill border-[1.5px] border-rule bg-blush px-3 font-semibold text-muted">
          Sold out
        </span>
      ) : (
        <div className="mt-auto">
          <AddToCart
            sizeId={size.id}
            productName={product.name}
            sizeLabel={size.label}
            pricePaise={size.pricePaise}
            packArt={product.packArt}
            maxQty={Math.min(MAX_QTY, size.stock)}
            next={`${href}?size=${size.id}`}
            variant="card"
            google={googleEnabled()}
          />
        </div>
      )}
    </li>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3.5 gap-y-7 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-11">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </ul>
  );
}
