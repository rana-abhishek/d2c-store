import "server-only";
import type { Sql } from "postgres";
import { CODE_MAX_LENGTH, normalizeCode, type DiscountCode } from "../discount";
import { getSql } from "../db";

export type CodeInput = {
  code: string; kind: "percent" | "flat"; value: number; minSubtotalPaise: number;
  startsAt: Date | null; endsAt: Date | null; maxUses: number | null; active: boolean;
};
export type CodeErrors = Partial<Record<"code" | "kind" | "value" | "minSubtotal" | "startsAt" | "endsAt" | "maxUses", string>>;
export type ParsedCode = { ok: true; value: CodeInput } | { ok: false; errors: CodeErrors };

const text = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
/** Whole rupees or rupees with up to two decimals, to paise. Null when it is not a plain non-negative amount. */
function rupeesToPaise(s: string): number | null {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}
function day(s: string): Date | null | "bad" {
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "bad";
  const d = new Date(`${s}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? "bad" : d;
}

/** Checks the form on the server. `used_count` is never read from it. Dates are India days: starts at 00:00, ends at the end of that day. */
export function parseCodeForm(f: FormData, fixedCode?: string): ParsedCode {
  const errors: CodeErrors = {};
  const code = fixedCode ?? normalizeCode(f.get("code"));
  if (!/^[A-Z0-9_-]{2,}$/.test(code) || code.length > CODE_MAX_LENGTH) errors.code = `Use 2 to ${CODE_MAX_LENGTH} letters, numbers, - or _.`;
  const kind = text(f, "kind");
  if (kind !== "percent" && kind !== "flat") errors.kind = "Choose percent or flat amount.";
  let value = 0;
  if (kind === "percent") {
    const v = text(f, "value");
    value = /^\d{1,3}$/.test(v) ? Number(v) : 0;
    if (value < 1 || value > 100) errors.value = "Enter a whole percent from 1 to 100.";
  } else if (kind === "flat") {
    const p = rupeesToPaise(text(f, "value"));
    if (p === null || p < 1) errors.value = "Enter an amount in rupees, more than 0.";
    else value = p;
  }
  let minSubtotalPaise = 0;
  const min = text(f, "minSubtotal");
  if (min) {
    const p = rupeesToPaise(min);
    if (p === null) errors.minSubtotal = "Enter an amount in rupees, or leave empty."; else minSubtotalPaise = p;
  }
  const s = day(text(f, "startsAt"));
  const e = day(text(f, "endsAt"));
  if (s === "bad") errors.startsAt = "Use a valid date.";
  if (e === "bad") errors.endsAt = "Use a valid date.";
  const startsAt = s === "bad" ? null : s;
  const endsAt = e === "bad" || e === null ? null : new Date(e.getTime() + 24 * 3600_000 - 1);
  if (startsAt && endsAt && endsAt < startsAt) errors.endsAt = "The end date must not be before the start date.";
  let maxUses: number | null = null;
  const mu = text(f, "maxUses");
  if (mu) {
    if (!/^\d{1,9}$/.test(mu) || Number(mu) < 1) errors.maxUses = "Enter a whole number, 1 or more, or leave empty.";
    else maxUses = Number(mu);
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { code, kind: kind as "percent" | "flat", value, minSubtotalPaise, startsAt, endsAt, maxUses, active: f.get("active") === "on" } };
}

export type CodeRow = DiscountCode;
export async function listCodes(sql: Sql = getSql()): Promise<CodeRow[]> {
  const rows = await sql`select code, kind, value, min_subtotal_paise, starts_at, ends_at, active, max_uses, used_count from discount_codes order by active desc, code`;
  return rows.map((r) => ({
    code: r.code, kind: r.kind, value: Number(r.value), minSubtotalPaise: Number(r.min_subtotal_paise), startsAt: r.starts_at, endsAt: r.ends_at,
    active: r.active, maxUses: r.max_uses === null ? null : Number(r.max_uses), usedCount: Number(r.used_count),
  }));
}
export const getCode = async (code: string, sql: Sql = getSql()) => (await listCodes(sql)).find((c) => c.code === code.toUpperCase()) ?? null;

export type SaveResult = { ok: true } | { ok: false; errors: CodeErrors };

export async function createCode(v: CodeInput, sql: Sql = getSql()): Promise<SaveResult> {
  const rows = await sql`
    insert into discount_codes (code, kind, value, min_subtotal_paise, starts_at, ends_at, max_uses, active)
    values (${v.code}, ${v.kind}, ${v.value}, ${v.minSubtotalPaise}, ${v.startsAt}, ${v.endsAt}, ${v.maxUses}, ${v.active})
    on conflict (code) do nothing returning id`;
  return rows.length ? { ok: true } : { ok: false, errors: { code: "That code already exists." } };
}

/** Edits every field except the code itself and `used_count`. */
export async function updateCode(v: CodeInput, sql: Sql = getSql()): Promise<SaveResult> {
  const rows = await sql`
    update discount_codes set kind = ${v.kind}, value = ${v.value}, min_subtotal_paise = ${v.minSubtotalPaise},
      starts_at = ${v.startsAt}, ends_at = ${v.endsAt}, max_uses = ${v.maxUses}, active = ${v.active}
    where code = ${v.code} returning id`;
  return rows.length ? { ok: true } : { ok: false, errors: { code: "Code not found." } };
}

export async function setCodeActive(code: string, active: boolean, sql: Sql = getSql()): Promise<boolean> {
  return (await sql`update discount_codes set active = ${active} where code = ${normalizeCode(code)} returning id`).length === 1;
}
