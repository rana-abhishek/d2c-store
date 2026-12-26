/** Delivery date estimate from a PIN code. Pure: no I/O, no clock reads (the caller passes `now`). */

export type PinZone = { name: string; firstDigits: string[]; minDays: number; maxDays: number };

export type DeliveryEstimate =
  | { ok: true; zone: string; minDays: number; maxDays: number; earliest: string; latest: string; label: string }
  | { ok: false; reason: "invalid" | "unknown"; error: string };

/** Name of the first-party cookie that remembers the shopper's PIN code. */
export const PIN_COOKIE = "kl_pin";

const PIN_RE = /^[1-9][0-9]{5}$/;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // India has no daylight saving, so a fixed offset is exact for Asia/Kolkata.

export const isValidPin = (pin: string) => PIN_RE.test(pin);

/** The Asia/Kolkata calendar day of `now`, as a UTC-midnight Date so day maths cannot drift. */
function istDay(now: Date): Date {
  const t = new Date(now.getTime() + IST_OFFSET_MS);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
}

/** Add working days (Monday to Saturday; Sundays are skipped) to a UTC-midnight day. */
function addWorkingDays(day: Date, n: number): Date {
  const d = new Date(day);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0) left--;
  }
  return d;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** "Thursday, 31 December" */
const label = (d: Date) => `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;

export function estimateDelivery(pin: string, zones: PinZone[], now: Date): DeliveryEstimate {
  if (!isValidPin(pin)) return { ok: false, reason: "invalid", error: "Enter a 6-digit PIN code that does not start with 0." };
  const zone = zones.find((z) => z.firstDigits.includes(pin.charAt(0)));
  if (!zone) return { ok: false, reason: "unknown", error: "Sorry, we do not deliver to that PIN code yet." };
  const today = istDay(now);
  const earliest = addWorkingDays(today, zone.minDays);
  const latest = addWorkingDays(today, zone.maxDays);
  return { ok: true, zone: zone.name, minDays: zone.minDays, maxDays: zone.maxDays, earliest: iso(earliest), latest: iso(latest), label: label(latest) };
}
