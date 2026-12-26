import { expect, it } from "vitest";
import { giftBoxPrice, validateGiftBox, type GiftBoxSetting, type GiftProduct } from "../src/lib/gift-box";

const box3: GiftBoxSetting = { key: "box-3", label: "Box of 3 jars", jars: 3, pricePaise: 12000 };
const prod = (id: string, categorySlug: string, sizes: [number, number, number][]): GiftProduct => ({
  id,
  name: `P${id}`,
  categorySlug,
  sizes: sizes.map(([grams, pricePaise, stock], i) => ({ id: `${id}-${i}`, grams, pricePaise, stock })),
});
const a = prod("a", "pickles", [[500, 49000, 5], [300, 32000, 5]]);
const b = prod("b", "chutneys", [[300, 25000, 0], [500, 40000, 3]]); // smallest sold out -> 500 g
const c = prod("c", "pickles", [[200, 18000, 1]]);

it("takes each product's smallest in-stock size and adds the box price", () => {
  const r = validateGiftBox(box3, [a, b, c]);
  expect(r).toMatchObject({ ok: true });
  if (!r.ok) return;
  expect(r.jars.map((j) => j.sizeId)).toEqual(["a-1", "b-1", "c-0"]);
  expect(giftBoxPrice(box3, r.jars)).toBe(32000 + 40000 + 18000 + 12000);
});
it("accepts the same product twice", () => {
  expect(validateGiftBox(box3, [a, a, a])).toMatchObject({ ok: true });
});
it("rejects the wrong number of jars", () => {
  expect(validateGiftBox(box3, [a, b])).toMatchObject({ ok: false, code: "count" });
  expect(validateGiftBox(box3, [a, b, c, a])).toMatchObject({ ok: false, code: "count" });
  expect(validateGiftBox(box3, [])).toMatchObject({ ok: false, code: "count" });
});
it("rejects products outside pickles and chutneys", () => {
  expect(validateGiftBox(box3, [a, b, prod("s", "spices", [[100, 9000, 5]])])).toMatchObject({ ok: false, code: "category" });
});
it("rejects a product with nothing in stock", () => {
  expect(validateGiftBox(box3, [a, b, prod("o", "pickles", [[300, 30000, 0]])])).toMatchObject({ ok: false, code: "out_of_stock" });
  expect(validateGiftBox(box3, [a, b, prod("n", "pickles", [])])).toMatchObject({ ok: false, code: "out_of_stock" });
});
it("prices an empty box as the box price alone, in paise integers", () => {
  expect(giftBoxPrice(box3, [])).toBe(12000);
  expect(Number.isInteger(giftBoxPrice(box3, [{ pricePaise: 1 }]))).toBe(true);
});
