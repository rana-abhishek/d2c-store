import { expect, it } from "vitest";
import type { GiftBoxSetting } from "../src/lib/gift-box";
import { finishReason, giftBoxHref, parseGiftSelection } from "../src/lib/gift-selection";

const boxes: GiftBoxSetting[] = [
  { key: "box-3", label: "Box of 3 jars", jars: 3, pricePaise: 12000 },
  { key: "box-4", label: "Box of 4 jars", jars: 4, pricePaise: 15000 },
];
const parse = (qs: string) => parseGiftSelection(new URLSearchParams(qs), boxes);

it("reads box, jars and note from the URL", () => {
  expect(parse("box=box-4&jar=12&jar=15&note=Hello")).toEqual({ boxKey: "box-4", jarIds: ["12", "15"], note: "Hello" });
});

it("falls back to the first box and drops bad, repeated jar ids", () => {
  expect(parse("box=nope&jar=x&jar=1&jar=1&jar=-2&jar=")).toEqual({ boxKey: "box-3", jarIds: ["1"], note: "" });
  expect(parseGiftSelection(new URLSearchParams(""), [])).toEqual({ boxKey: "", jarIds: [], note: "" });
});

it("applies add, remove and size once", () => {
  expect(parse("box=box-3&jar=1&jar=2&add=3").jarIds).toEqual(["1", "2", "3"]);
  expect(parse("box=box-3&jar=1&jar=2&add=2").jarIds).toEqual(["1", "2"]);
  expect(parse("box=box-3&jar=1&jar=2&remove=1").jarIds).toEqual(["2"]);
  expect(parse("box=box-4&jar=1&jar=2&jar=3&jar=4&size=box-3")).toMatchObject({ boxKey: "box-3", jarIds: ["1", "2", "3"] });
});

it("keeps a long note so the server can refuse it, and reads FormData too", () => {
  expect(parse(`note=${"a".repeat(300)}`).note).toHaveLength(300);
  const form = new FormData();
  form.append("box", "box-3");
  form.append("jar", "5");
  form.append("price", "1");
  expect(parseGiftSelection(form, boxes)).toEqual({ boxKey: "box-3", jarIds: ["5"], note: "" });
});

it("builds a URL that parses back to the same selection", () => {
  const sel = { boxKey: "box-4", jarIds: ["12", "15"], note: "Happy new year, Nani & co" };
  expect(parse(giftBoxHref(sel).split("?")[1]!)).toEqual(sel);
  expect(giftBoxHref({ boxKey: "", jarIds: [], note: "" })).toBe("/gift-box");
});

it("says why the box cannot be finished yet", () => {
  expect(finishReason(3, 4)).toBe("Add one more jar to finish");
  expect(finishReason(1, 4)).toBe("Add 3 more jars to finish");
  expect(finishReason(5, 4)).toBe("Remove one jar to finish");
  expect(finishReason(4, 4)).toBeNull();
});
