import "server-only";
import type { Sql } from "postgres";
import { giftBoxPrice, validateGiftBox, type GiftBoxSetting } from "@/lib/gift-box";
import { NOTE_MAX, type GiftSelection } from "@/lib/gift-selection";
import { listProducts } from "./catalog";

export type GiftBoxResult =
  | { ok: true; giftBoxId: string; totalPaise: number }
  | { ok: false; code: "unknown_box" | "note" | "unavailable" | "count" | "category" | "out_of_stock"; error: string };

/**
 * Checks the box against the live catalogue and writes the box, its jars and one cart line in one transaction.
 * Prices come from the database and the box setting, never from the caller. Nothing is written when any check fails.
 */
export async function addGiftBoxToCart(sql: Sql, shopperId: string, sel: GiftSelection, boxes: GiftBoxSetting[]): Promise<GiftBoxResult> {
  const box = boxes.find((b) => b.key === sel.boxKey);
  if (!box) return { ok: false, code: "unknown_box", error: "That box size is not available." };
  if ([...sel.note].length > NOTE_MAX) return { ok: false, code: "note", error: `Your note can be up to ${NOTE_MAX} characters.` };
  return sql.begin(async (tx): Promise<GiftBoxResult> => {
    const sx = tx as unknown as Sql;
    const catalogue = await listProducts({}, sx);
    const products = sel.jarIds.map((id) => catalogue.find((p) => p.id === id));
    if (products.some((p) => !p)) return { ok: false, code: "unavailable", error: "One of the jars is no longer available." };
    const check = validateGiftBox(box, products.map((p) => ({ id: p!.id, name: p!.name, categorySlug: p!.categorySlug, sizes: p!.sizes })));
    if (!check.ok) return check;
    // Lock the chosen sizes so the stock we just read cannot change under this check.
    const sizeIds = check.jars.map((j) => j.sizeId);
    const live = await sx`select id::text as id from product_sizes where id in ${sx(sizeIds)} and active and stock > 0 for update`;
    if (live.length !== new Set(sizeIds).size) return { ok: false, code: "out_of_stock", error: "One of the jars just sold out." };
    const [row] = await sx`insert into gift_boxes (shopper_id, box_key, note) values (${shopperId}, ${box.key}, ${sel.note}) returning id::text as id`;
    for (const sizeId of new Set(sizeIds)) {
      const qty = sizeIds.filter((s) => s === sizeId).length;
      await sx`insert into gift_box_items (gift_box_id, size_id, qty) values (${row!.id}, ${sizeId}, ${qty})`;
    }
    await sx`insert into cart_lines (shopper_id, gift_box_id, qty) values (${shopperId}, ${row!.id}, 1)`;
    return { ok: true, giftBoxId: row!.id as string, totalPaise: giftBoxPrice(box, check.jars) };
  }) as Promise<GiftBoxResult>;
}
