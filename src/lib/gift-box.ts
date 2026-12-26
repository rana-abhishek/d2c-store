/** Gift box rules shared by the builder and the cart. Pure, paise integers only. */

export type GiftBoxSetting = { key: string; label: string; jars: number; pricePaise: number };
export type GiftSize = { id: string; grams: number; pricePaise: number; stock: number };
export type GiftProduct = { id: string; name: string; categorySlug: string; sizes: GiftSize[] };
export type GiftJar = { productId: string; name: string; sizeId: string; pricePaise: number };

export const GIFT_BOX_CATEGORIES: readonly string[] = ["pickles", "chutneys"];

export type GiftBoxCheck =
  | { ok: true; jars: GiftJar[] }
  | { ok: false; code: "count" | "category" | "out_of_stock"; error: string };

/** The jar a product contributes: its smallest in-stock size. `sizes` are the product's active sizes. */
export function giftJarSize(sizes: GiftSize[]): GiftSize | undefined {
  return sizes.filter((s) => s.stock > 0).sort((a, b) => a.grams - b.grams || a.pricePaise - b.pricePaise)[0];
}

export function validateGiftBox(box: GiftBoxSetting, products: GiftProduct[]): GiftBoxCheck {
  if (products.length !== box.jars) {
    return { ok: false, code: "count", error: `${box.label} needs exactly ${box.jars} jars. You have chosen ${products.length}.` };
  }
  const jars: GiftJar[] = [];
  for (const p of products) {
    if (!GIFT_BOX_CATEGORIES.includes(p.categorySlug)) {
      return { ok: false, code: "category", error: `${p.name} cannot go in a gift box. Choose pickles or chutneys.` };
    }
    const size = giftJarSize(p.sizes);
    if (!size) return { ok: false, code: "out_of_stock", error: `${p.name} is sold out.` };
    jars.push({ productId: p.id, name: p.name, sizeId: size.id, pricePaise: size.pricePaise });
  }
  return { ok: true, jars };
}

/** Sum of the jars' prices plus the box's own price (crate and packing). */
export function giftBoxPrice(box: Pick<GiftBoxSetting, "pricePaise">, jars: Pick<GiftJar, "pricePaise">[]): number {
  return jars.reduce((sum, j) => sum + j.pricePaise, box.pricePaise);
}
