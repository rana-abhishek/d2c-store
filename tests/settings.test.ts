import { expect, it } from "vitest";
import { DEFAULT_GIFT_BOXES, DEFAULT_PIN_ZONES, parseGiftBoxes, parsePaise, parsePinZones } from "../src/server/settings";

it("accepts the seed values", () => {
  expect(parsePinZones(DEFAULT_PIN_ZONES)).toEqual(DEFAULT_PIN_ZONES);
  expect(parseGiftBoxes(DEFAULT_GIFT_BOXES)).toEqual(DEFAULT_GIFT_BOXES);
  expect(parsePaise(99900)).toBe(99900);
  expect(parsePaise(0)).toBe(0);
});
it("accepts a JSON string holding valid data", () => {
  expect(parsePaise("7900")).toBe(7900);
  expect(parsePinZones(JSON.stringify(DEFAULT_PIN_ZONES))).toEqual(DEFAULT_PIN_ZONES);
});
it("returns null for bad JSON and wrong types", () => {
  for (const bad of ["{not json", "", null, undefined, {}, [], true]) {
    expect(parsePinZones(bad)).toBeNull();
  }
  for (const bad of ["{not json", null, undefined, {}, "x"]) expect(parseGiftBoxes(bad)).toBeNull();
});
it("rejects amounts that are not whole non-negative paise", () => {
  for (const bad of [-1, 1.5, "abc", NaN, Infinity, null, "1.5", 2 ** 60]) expect(parsePaise(bad)).toBeNull();
});
it("rejects a bad zone", () => {
  const z = DEFAULT_PIN_ZONES[0];
  expect(parsePinZones([{ ...z, maxDays: 1 }])).toBeNull(); // max below min
  expect(parsePinZones([{ ...z, firstDigits: [] }])).toBeNull();
  expect(parsePinZones([{ ...z, firstDigits: ["12"] }])).toBeNull();
  expect(parsePinZones([{ ...z, minDays: "3" }])).toBeNull();
  expect(parsePinZones([z, { ...z, name: "Dup" }])).toBeNull(); // same first digit in two zones
});
it("rejects a bad gift box", () => {
  const b = DEFAULT_GIFT_BOXES[0];
  expect(parseGiftBoxes([{ ...b, jars: 0 }])).toBeNull();
  expect(parseGiftBoxes([{ ...b, pricePaise: -5 }])).toBeNull();
  expect(parseGiftBoxes([{ ...b, label: "" }])).toBeNull();
  expect(parseGiftBoxes([b, b])).toBeNull(); // duplicate key
});
