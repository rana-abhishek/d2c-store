import type { Sql } from "postgres";
import { parseGiftBoxes, parsePaise, parsePinZones } from "../settings";

export type SettingsValues = {
  freeDeliveryMinPaise: number;
  deliveryFeePaise: number;
  giftBoxes: { key: string; label: string; jars: number; pricePaise: number }[];
  pinZones: { name: string; firstDigits: string[]; minDays: number; maxDays: number }[];
};
export type SettingsResult = { ok: true } | { ok: false; error: string; fieldErrors: Record<string, string> };

/** "1,299" or "1299.50" in rupees to paise. Null when it is not a plain amount of at most 2 decimals. */
export function rupeesToPaise(raw: unknown): number | null {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(raw ?? "").trim().replace(/,/g, ""));
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
}
const whole = (raw: unknown) => (/^\d{1,4}$/.test(String(raw ?? "").trim()) ? Number(String(raw).trim()) : null);

/**
 * Checks a settings form against the stored values. Only the numbers, prices and names are editable: box keys and
 * pin-code digits come from the stored rows, so the form cannot add, remove or re-key anything.
 */
export function parseSettingsForm(form: FormData, current: SettingsValues): { values?: SettingsValues; fieldErrors: Record<string, string> } {
  const fe: Record<string, string> = {};
  const money = (name: string, label: string) => {
    const v = rupeesToPaise(form.get(name));
    if (v === null) fe[name] = `${label}: enter an amount in rupees, like 79 or 999.50.`;
    return v ?? 0;
  };
  const freeDeliveryMinPaise = money("free_min", "Free delivery above");
  const deliveryFeePaise = money("delivery_fee", "Delivery fee");
  const giftBoxes = current.giftBoxes.map((b, i) => {
    const label = String(form.get(`box_${i}_label`) ?? "").trim().replace(/\s+/g, " ");
    if (!label || label.length > 60) fe[`box_${i}_label`] = "Give the box a name of up to 60 characters.";
    const jars = whole(form.get(`box_${i}_jars`));
    if (!jars || jars < 1 || jars > 24) fe[`box_${i}_jars`] = "Jars: a whole number from 1 to 24.";
    return { key: b.key, label, jars: jars ?? 0, pricePaise: money(`box_${i}_price`, "Box price") };
  });
  const pinZones = current.pinZones.map((z, i) => {
    const minDays = whole(form.get(`zone_${i}_min`));
    const maxDays = whole(form.get(`zone_${i}_max`));
    if (minDays === null || maxDays === null || minDays > 60 || maxDays > 60) fe[`zone_${i}_min`] = `${z.name}: days must be whole numbers up to 60.`;
    else if (maxDays < minDays) fe[`zone_${i}_max`] = `${z.name}: the latest day cannot be before the earliest.`;
    return { ...z, minDays: minDays ?? 0, maxDays: maxDays ?? 0 };
  });
  if (Object.keys(fe).length) return { fieldErrors: fe };
  // Last line of defence: the same parsers the store reads with must accept what is about to be written.
  if (parsePaise(freeDeliveryMinPaise) === null || parsePaise(deliveryFeePaise) === null || !parseGiftBoxes(giftBoxes) || !parsePinZones(pinZones)) {
    return { fieldErrors: { form: "Those values could not be saved." } };
  }
  return { values: { freeDeliveryMinPaise, deliveryFeePaise, giftBoxes, pinZones }, fieldErrors: {} };
}

export async function readSettingsValues(sql: Sql): Promise<SettingsValues> {
  const rows = await sql`select key, value from settings`;
  const byKey = new Map(rows.map((r) => [String(r.key), r.value]));
  return {
    freeDeliveryMinPaise: parsePaise(byKey.get("free_delivery_min_paise")) ?? 0,
    deliveryFeePaise: parsePaise(byKey.get("delivery_fee_paise")) ?? 0,
    giftBoxes: parseGiftBoxes(byKey.get("gift_boxes")) ?? [],
    pinZones: parsePinZones(byKey.get("pin_zones")) ?? [],
  };
}

export async function writeSettings(sql: Sql, v: SettingsValues): Promise<void> {
  await sql.begin(async (tx) => {
    const put = (key: string, value: unknown) =>
      tx`insert into settings (key, value) values (${key}, ${tx.json(value as never)}) on conflict (key) do update set value = excluded.value`;
    await put("free_delivery_min_paise", v.freeDeliveryMinPaise);
    await put("delivery_fee_paise", v.deliveryFeePaise);
    await put("gift_boxes", v.giftBoxes);
    await put("pin_zones", v.pinZones);
  });
}
