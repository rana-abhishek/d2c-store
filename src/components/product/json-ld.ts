import type { Product } from "@/server/catalog";

/** schema.org Product, prices from the catalogue (server) only. */
export function productJsonLd(product: Product, url: string) {
  const prices = product.sizes.map((s) => s.pricePaise / 100);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortLine,
    url,
    ...(product.sizes.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "INR",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: product.sizes.length,
            availability: product.sizes.some((s) => s.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };
}

/** JSON for a <script> tag: `<` becomes < so text such as "</script>" cannot end the tag. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
