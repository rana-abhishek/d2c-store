import { expect, it } from "vitest";
import { activeFilterCount, MAX_QUERY_LENGTH, parseShopQuery, toProductFilter } from "../src/lib/filters";

it("accepts valid params", () => {
  expect(parseShopQuery({ category: "Pickles", spice: "2", min: "100", max: "300", q: "  mango  " })).toEqual({
    category: "pickles", spice: 2, min: 100, max: 300, q: "mango",
  });
});
it("drops invalid values", () => {
  const q = parseShopQuery({ category: "a b;drop", spice: "x", min: "-5", max: "1e3", q: "" });
  expect(q).toEqual({ q: "" });
  expect(parseShopQuery({ spice: "1.5", min: "" })).toEqual({ q: "" });
});
it("clamps spice and price, and swaps a reversed range", () => {
  expect(parseShopQuery({ spice: "9", min: "99999999" })).toEqual({ spice: 3, min: 1_000_000, q: "" });
  expect(parseShopQuery({ min: "500", max: "200" })).toMatchObject({ min: 200, max: 500 });
});
it("uses the first value of a repeated param and limits search length", () => {
  expect(parseShopQuery({ spice: ["1", "3"] }).spice).toBe(1);
  expect(parseShopQuery({ q: "x".repeat(500) }).q).toHaveLength(MAX_QUERY_LENGTH);
  expect(parseShopQuery({ q: "a \n\t b" }).q).toBe("a b");
});
it("converts to a catalogue filter in paise", () => {
  expect(toProductFilter({ category: "spices", spice: 0, min: 10, max: 20, q: "haldi" })).toEqual({
    category: "spices", spice: 0, minPaise: 1000, maxPaise: 2000, search: "haldi",
  });
  expect(toProductFilter({ q: "" })).toEqual({});
});
it("counts active filters", () => {
  const q = { category: "spices", spice: 1, min: 5, q: "x" };
  expect(activeFilterCount(q, true)).toBe(3);
  expect(activeFilterCount(q, false)).toBe(2);
});
