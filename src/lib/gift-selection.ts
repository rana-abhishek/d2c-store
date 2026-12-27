import type { GiftBoxSetting } from "./gift-box";

/** Anything with `get` and `getAll`: URLSearchParams and FormData both fit. */
export type ParamReader = { get(name: string): unknown; getAll(name: string): unknown[] };

export const NOTE_MAX = 200;
const MAX_JARS = 50; // hard stop for hand-made URLs; the box's own size is checked separately

export type GiftSelection = { boxKey: string; jarIds: string[]; note: string };

const str = (v: unknown) => (typeof v === "string" ? v : "");
const isId = (v: string) => /^[0-9]{1,18}$/.test(v);

/**
 * Reads the box choice from the URL (or a form). The URL is only a draft: prices and rules are checked again on the server.
 * `size`, `add` and `remove` are the no-JavaScript buttons; each is applied once and then dropped from the canonical URL.
 */
export function parseGiftSelection(p: ParamReader, boxes: GiftBoxSetting[]): GiftSelection {
  const wanted = str(p.get("size")) || str(p.get("box"));
  const box = boxes.find((b) => b.key === wanted) ?? boxes[0];
  let jarIds = [...new Set(p.getAll("jar").map(str).filter(isId))];
  const remove = str(p.get("remove"));
  if (remove) jarIds = jarIds.filter((id) => id !== remove);
  const add = str(p.get("add"));
  if (isId(add) && !jarIds.includes(add)) jarIds.push(add);
  // Switching to a smaller box keeps the first jars that fit.
  if (str(p.get("size")) && box) jarIds = jarIds.slice(0, box.jars);
  return { boxKey: box?.key ?? "", jarIds: jarIds.slice(0, MAX_JARS), note: str(p.get("note")).replace(/\r\n?/g, "\n").slice(0, 2000) };
}

/** The canonical, shareable URL for a selection. `path` is where the builder lives. */
export function giftBoxHref(sel: GiftSelection, extra: Record<string, string> = {}, path = "/gift-box"): string {
  const q = new URLSearchParams();
  if (sel.boxKey) q.set("box", sel.boxKey);
  sel.jarIds.forEach((id) => q.append("jar", id));
  if (sel.note) q.set("note", sel.note);
  Object.entries(extra).forEach(([k, v]) => q.set(k, v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

/** Why the finish button is off, or null when the box is full. */
export function finishReason(filled: number, jars: number): string | null {
  if (filled < jars) return `Add ${jars - filled === 1 ? "one more jar" : `${jars - filled} more jars`} to finish`;
  if (filled > jars) return `Remove ${filled - jars === 1 ? "one jar" : `${filled - jars} jars`} to finish`;
  return null;
}
