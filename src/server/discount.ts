import "server-only";
import type { Sql } from "postgres";
import { formatPaiseUp } from "@/lib/money";
import { getSql } from "./db";

/** A discount code row. Money is paise; `value` is a percent (1 to 100) or paise, by `kind`. */
export type DiscountCode = {
  code: string;
  kind: "percent" | "flat";
  value: number;
  minSubtotalPaise: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
  maxUses: number | null;
  usedCount: number;
};

export type CodeCheck = { ok: true; amountPaise: number } | { ok: false; reason: string };

/** Longest code we look up; real codes are short, so anything longer is simply unknown. */
export const CODE_MAX_LENGTH = 40;

/** Applying a code: trim and upper-case, nothing else. */
export const normalizeCode = (raw: unknown): string => (typeof raw === "string" ? raw.trim().toUpperCase() : "");

/** Percent rounds down to whole paise. A flat amount never exceeds the subtotal. Pure. */
export function discountAmount(code: Pick<DiscountCode, "kind" | "value">, subtotalPaise: number): number {
  const base = Math.max(0, subtotalPaise);
  return code.kind === "percent" ? Math.floor((base * code.value) / 100) : Math.min(code.value, base);
}

/** Is the code usable for this subtotal now? Pure: the caller passes `now`. */
export function checkCode(code: DiscountCode, subtotalPaise: number, now: Date): CodeCheck {
  if (!code.active) return { ok: false, reason: "This code is not active." };
  if (code.startsAt && now < code.startsAt) return { ok: false, reason: "This code is not valid yet." };
  if (code.endsAt && now > code.endsAt) return { ok: false, reason: "This code has expired." };
  if (code.maxUses !== null && code.usedCount >= code.maxUses) return { ok: false, reason: "This code has been used up." };
  if (subtotalPaise < code.minSubtotalPaise) {
    return { ok: false, reason: `Add ${formatPaiseUp(code.minSubtotalPaise - subtotalPaise)} more to use this code.` };
  }
  return { ok: true, amountPaise: discountAmount(code, subtotalPaise) };
}

const toCode = (r: Record<string, unknown>): DiscountCode => ({
  code: r.code as string,
  kind: r.kind as "percent" | "flat",
  value: Number(r.value),
  minSubtotalPaise: Number(r.min_subtotal_paise),
  startsAt: (r.starts_at as Date | null) ?? null,
  endsAt: (r.ends_at as Date | null) ?? null,
  active: r.active as boolean,
  maxUses: r.max_uses === null ? null : Number(r.max_uses),
  usedCount: Number(r.used_count),
});

/** The code row for an already-normalised code, or null. */
export async function findCode(code: string, sql: Sql = getSql()): Promise<DiscountCode | null> {
  if (!code || code.length > CODE_MAX_LENGTH) return null;
  const [row] = await sql`select code, kind, value, min_subtotal_paise, starts_at, ends_at, active, max_uses, used_count
    from discount_codes where code = ${code}`;
  return row ? toCode(row) : null;
}

export async function savedCode(shopperId: string, sql: Sql = getSql()): Promise<string | null> {
  const [row] = await sql`select cart_discount_code from shoppers where id = ${shopperId}`;
  return (row?.cart_discount_code as string | null) ?? null;
}

export async function saveCode(shopperId: string, code: string | null, sql: Sql = getSql()): Promise<void> {
  await sql`update shoppers set cart_discount_code = ${code} where id = ${shopperId}`;
}
