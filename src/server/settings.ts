import "server-only";
import type { PinZone } from "@/lib/delivery";
import type { GiftBoxSetting } from "@/lib/gift-box";
import { getSql } from "./db";

/**
 * Typed readers for the store settings rows. Admins edit them (stage 5), so nothing is cached:
 * every call reads the database. Bad or missing data logs a warning (key only, never the value) and falls back
 * to the same values the seed writes.
 */

export const DEFAULT_PIN_ZONES: PinZone[] = [
  { name: "North", firstDigits: ["1", "2"], minDays: 3, maxDays: 5 },
  { name: "West", firstDigits: ["3", "4"], minDays: 2, maxDays: 4 },
  { name: "South", firstDigits: ["5", "6"], minDays: 4, maxDays: 6 },
  { name: "East and North-east", firstDigits: ["7", "8"], minDays: 5, maxDays: 7 },
  { name: "Central", firstDigits: ["9", "0"], minDays: 4, maxDays: 6 },
];
export const DEFAULT_FREE_DELIVERY_MIN_PAISE = 99_900;
export const DEFAULT_DELIVERY_FEE_PAISE = 7_900;
export const DEFAULT_GIFT_BOXES: GiftBoxSetting[] = [
  { key: "box-3", label: "Box of 3 jars", jars: 3, pricePaise: 12_000 },
  { key: "box-4", label: "Box of 4 jars", jars: 4, pricePaise: 15_000 },
];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= min;
const isStr = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

/** A jsonb column normally arrives parsed; tolerate a JSON string too. Returns undefined when it does not parse. */
function unwrap(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/** Each parser returns null when the shape is wrong. */
export function parsePaise(value: unknown): number | null {
  const v = unwrap(value);
  return isInt(v, 0) ? v : null;
}

export function parsePinZones(value: unknown): PinZone[] | null {
  const v = unwrap(value);
  if (!Array.isArray(v) || v.length === 0) return null;
  const seen = new Set<string>();
  const zones: PinZone[] = [];
  for (const z of v) {
    if (!isObj(z) || !isStr(z.name) || !isInt(z.minDays, 0) || !isInt(z.maxDays, 0) || z.maxDays < z.minDays) return null;
    const digits = z.firstDigits;
    if (!Array.isArray(digits) || digits.length === 0 || !digits.every((d) => typeof d === "string" && /^[0-9]$/.test(d))) return null;
    if (digits.some((d) => seen.has(d))) return null; // a digit may belong to one zone only
    digits.forEach((d) => seen.add(d));
    zones.push({ name: z.name, firstDigits: digits, minDays: z.minDays, maxDays: z.maxDays });
  }
  return zones;
}

export function parseGiftBoxes(value: unknown): GiftBoxSetting[] | null {
  const v = unwrap(value);
  if (!Array.isArray(v)) return null;
  const keys = new Set<string>();
  const boxes: GiftBoxSetting[] = [];
  for (const b of v) {
    if (!isObj(b) || !isStr(b.key) || !isStr(b.label) || !isInt(b.jars, 1) || !isInt(b.pricePaise, 0) || keys.has(b.key)) return null;
    keys.add(b.key);
    boxes.push({ key: b.key, label: b.label, jars: b.jars, pricePaise: b.pricePaise });
  }
  return boxes;
}

async function read<T>(key: string, parse: (v: unknown) => T | null, fallback: T): Promise<T> {
  try {
    const [row] = await getSql()`select value from settings where key = ${key}`;
    const parsed = row ? parse(row.value) : null;
    if (parsed !== null) return parsed;
    console.warn(`settings: "${key}" is missing or has an invalid shape, using the default`);
  } catch {
    console.warn(`settings: could not read "${key}", using the default`);
  }
  return fallback;
}

export const getPinZones = () => read("pin_zones", parsePinZones, DEFAULT_PIN_ZONES);
export const getFreeDeliveryMinPaise = () => read("free_delivery_min_paise", parsePaise, DEFAULT_FREE_DELIVERY_MIN_PAISE);
export const getDeliveryFeePaise = () => read("delivery_fee_paise", parsePaise, DEFAULT_DELIVERY_FEE_PAISE);
export const getGiftBoxes = () => read("gift_boxes", parseGiftBoxes, DEFAULT_GIFT_BOXES);
