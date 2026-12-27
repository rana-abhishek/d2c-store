import { giftJarSize } from "@/lib/gift-box";
import { formatPaise } from "@/lib/money";
import type { Product } from "@/server/catalog";
import { PackArt } from "@/components/product/pack-art";
import { SpiceLevel } from "@/components/product/product-card";


/** The shop card's look with "Add to box". Submits the surrounding GET form with `add=<product id>`. */
export function JarCard({ product, chosen, full }: { product: Product; chosen: boolean; full: boolean }) {
  const size = giftJarSize(product.sizes);
  const base = "mt-auto flex min-h-11 w-full items-center justify-center rounded-pill border-[1.5px] px-3 font-semibold";
  return (
    <li className="flex flex-col">
      <div className="grid aspect-[4/5] place-items-center bg-blush">
        <PackArt art={product.packArt} className="h-[78%] w-auto" />
      </div>
      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h3 className="text-lg leading-snug">{product.name}</h3>
        <span className="whitespace-nowrap font-medium">{size ? formatPaise(size.pricePaise) : "Sold out"}</span>
      </div>
      <p className="mt-1 text-small text-muted">{size ? `${size.grams} g jar. ${product.shortLine}` : product.shortLine}</p>
      <p className="mb-4 mt-1 text-small">
        <SpiceLevel level={product.spiceLevel} />
      </p>
      {!size ? (
        <span className={`${base} border-rule bg-blush text-muted`}>Sold out</span>
      ) : chosen ? (
        <button type="submit" name="remove" value={product.id} aria-label={`Remove ${product.name} from box`} className={`${base} border-plum bg-plum text-white`}>
          In your box. Remove
        </button>
      ) : (
        <button
          type="submit"
          name="add"
          value={product.id}
          disabled={full}
          aria-label={`Add to box, ${product.name}`}
          className={`${base} border-plum hover:bg-plum hover:text-white disabled:border-rule disabled:text-muted disabled:hover:bg-transparent disabled:hover:text-muted`}
        >
          {full ? "Box is full" : "Add to box"}
        </button>
      )}
    </li>
  );
}
