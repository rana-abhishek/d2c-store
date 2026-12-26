import { expect, it } from "vitest";
import { productJsonLd, safeJson } from "../src/components/product/json-ld";
import { pickSize } from "../src/components/product/pick-size";
import type { Product } from "../src/server/catalog";

const sizes = [
  { id: "1", stock: 0 },
  { id: "2", stock: 4 },
  { id: "3", stock: 9 },
];

it("picks the size in ?size=, even when sold out", () => {
  expect(pickSize(sizes, "3")?.id).toBe("3");
  expect(pickSize(sizes, ["2", "3"])?.id).toBe("2");
  expect(pickSize(sizes, "1")?.id).toBe("1");
});
it("falls back to the first in-stock size, then the first size", () => {
  expect(pickSize(sizes, undefined)?.id).toBe("2");
  expect(pickSize(sizes, "nope")?.id).toBe("2");
  expect(pickSize([{ id: "9", stock: 0 }], undefined)?.id).toBe("9");
  expect(pickSize([], "1")).toBeUndefined();
});
it("escapes < so a script tag cannot be closed from inside the JSON", () => {
  const out = safeJson({ name: "</script><script>alert(1)</script>" });
  expect(out).not.toContain("<");
  expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
});
it("builds an offer from server prices in rupees", () => {
  const p = { name: "X", shortLine: "y", sizes: [{ pricePaise: 32000, stock: 0 }, { pricePaise: 49000, stock: 3 }] } as unknown as Product;
  const ld = productJsonLd(p, "/shop/a/x");
  expect(ld.offers).toMatchObject({ priceCurrency: "INR", lowPrice: 320, highPrice: 490, offerCount: 2, availability: "https://schema.org/InStock" });
  expect(productJsonLd({ ...p, sizes: [] }, "/").offers).toBeUndefined();
});

it("absoluteUrl builds an absolute URL on the production domain", async () => {
  const { absoluteUrl } = await import("../src/lib/site-url");
  expect(absoluteUrl("/shop/a/x")).toBe("https://store.abhishekrana.dev/shop/a/x");
});
