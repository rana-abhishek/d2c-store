import "server-only";
import type { Sql } from "postgres";
import { MAX_QTY } from "@/lib/cart";
import { giftBoxPrice, type GiftBoxSetting } from "@/lib/gift-box";
import { checkCode, findCode, savedCode, type DiscountCode } from "./discount";
import { getSql } from "./db";
import { DEFAULT_DELIVERY_FEE_PAISE, DEFAULT_FREE_DELIVERY_MIN_PAISE, DEFAULT_GIFT_BOXES, parseGiftBoxes, parsePaise } from "./settings";

export { MAX_QTY };

// ---------------------------------------------------------------------------------------------
// Pure pricing: subtotal -> discount -> delivery -> total. Stage 4 checkout reuses it.
// ---------------------------------------------------------------------------------------------

export type PricingInput = {
  /** Paise for each line that counts (already multiplied by quantity). Unavailable lines are not passed in. */
  lineTotals: number[];
  code: DiscountCode | null;
  freeDeliveryMinPaise: number;
  deliveryFeePaise: number;
  now: Date;
};

export type Pricing = {
  subtotalPaise: number;
  discountPaise: number;
  /** Set when a code was given but cannot be used now; the discount is then 0. */
  codeProblem: string | null;
  deliveryPaise: number;
  totalPaise: number;
  /** How much more (after discount) unlocks free delivery; 0 when already free or the cart is empty. */
  freeDeliveryGapPaise: number;
};

export function priceCart(input: PricingInput): Pricing {
  const subtotalPaise = input.lineTotals.reduce((a, b) => a + b, 0);
  let discountPaise = 0;
  let codeProblem: string | null = null;
  if (input.code && subtotalPaise > 0) {
    const check = checkCode(input.code, subtotalPaise, input.now);
    if (check.ok) discountPaise = check.amountPaise;
    else codeProblem = check.reason;
  }
  const discounted = subtotalPaise - discountPaise;
  const free = discounted >= input.freeDeliveryMinPaise;
  const deliveryPaise = subtotalPaise === 0 || free ? 0 : input.deliveryFeePaise;
  return {
    subtotalPaise,
    discountPaise,
    codeProblem,
    deliveryPaise,
    totalPaise: discounted + deliveryPaise,
    freeDeliveryGapPaise: subtotalPaise === 0 || free ? 0 : input.freeDeliveryMinPaise - discounted,
  };
}

// ---------------------------------------------------------------------------------------------
// Reading the cart
// ---------------------------------------------------------------------------------------------

export type CartItem = {
  kind: "item";
  lineId: string;
  sizeId: string;
  productName: string;
  productHref: string;
  packArt: string;
  photoUrl: string | null;
  sizeLabel: string;
  unitPaise: number;
  stock: number;
  /** The quantity the shopper asked for. */
  requestedQty: number;
  /** What is counted: the request, held to the stock. */
  qty: number;
  available: boolean;
  /** Why the line is not counted, or the note about a reduced quantity. */
  note: string | null;
  linePaise: number;
};

export type CartBoxJar = { name: string; sizeLabel: string; qty: number; pricePaise: number };
export type CartBox = {
  kind: "box";
  lineId: string;
  boxId: string;
  label: string;
  note: string;
  jars: CartBoxJar[];
  available: boolean;
  unavailableNote: string | null;
  linePaise: number;
};

export type Cart = Pricing & {
  items: CartItem[];
  boxes: CartBox[];
  /** The saved code text, when one is saved (even if it cannot be used now). */
  code: string | null;
  /** The code is saved and is giving a discount. */
  codeApplied: boolean;
  /** The header number: every line's quantity (a gift box counts as 1), same as `cartCount`. */
  count: number;
  freeDeliveryMinPaise: number;
  deliveryFeePaise: number;
};

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function pricingSettings(sql: Sql) {
  const rows = await sql`select key, value from settings where key in ('free_delivery_min_paise', 'delivery_fee_paise', 'gift_boxes')`;
  const by = new Map(rows.map((r) => [r.key as string, r.value]));
  return {
    freeDeliveryMinPaise: parsePaise(by.get("free_delivery_min_paise")) ?? DEFAULT_FREE_DELIVERY_MIN_PAISE,
    deliveryFeePaise: parsePaise(by.get("delivery_fee_paise")) ?? DEFAULT_DELIVERY_FEE_PAISE,
    giftBoxes: parseGiftBoxes(by.get("gift_boxes")) ?? DEFAULT_GIFT_BOXES,
  };
}

/** Everything the cart page, the header and (later) checkout need, worked out from the database. */
export async function getCart(shopperId: string, sql: Sql = getSql(), now: Date = new Date()): Promise<Cart> {
  const settings = await pricingSettings(sql);

  const lineRows: Row[] = await sql`
    select l.id as line_id, l.qty, l.gift_box_id, s.id as size_id, s.label, s.price_paise, s.stock, s.active,
      p.name, p.slug, p.pack_art, p.photo_url, p.status as product_status, c.slug as category_slug, c.status as category_status
    from cart_lines l
    left join product_sizes s on s.id = l.size_id
    left join products p on p.id = s.product_id
    left join categories c on c.id = p.category_id
    where l.shopper_id = ${shopperId} and l.size_id is not null
    order by l.id`;

  const items: CartItem[] = lineRows.map((r) => {
    const unitPaise = Number(r.price_paise);
    const stock = Number(r.stock);
    const requestedQty = Number(r.qty);
    const visible = r.product_status === "published" && r.category_status === "visible" && r.active === true;
    const sold = stock <= 0;
    const available = visible && !sold;
    const qty = available ? Math.min(requestedQty, stock) : 0;
    let note: string | null = null;
    if (!visible) note = "No longer available";
    else if (sold) note = "Sold out";
    else if (qty < requestedQty) note = `Only ${stock} left, so we have counted ${qty}.`;
    return {
      kind: "item", lineId: String(r.line_id), sizeId: String(r.size_id), productName: r.name,
      productHref: `/shop/${r.category_slug}/${r.slug}`, packArt: r.pack_art, photoUrl: r.photo_url, sizeLabel: r.label,
      unitPaise, stock, requestedQty, qty, available, note, linePaise: unitPaise * qty,
    };
  });

  const boxRows: Row[] = await sql`
    select l.id as line_id, b.id as box_id, b.box_key, b.note,
      coalesce(json_agg(json_build_object('qty', i.qty, 'label', s.label, 'price', s.price_paise::text, 'stock', s.stock, 'active', s.active,
        'name', p.name, 'pstatus', p.status, 'cstatus', c.status) order by i.size_id) filter (where i.size_id is not null), '[]'::json) as jars
    from cart_lines l
    join gift_boxes b on b.id = l.gift_box_id
    left join gift_box_items i on i.gift_box_id = b.id
    left join product_sizes s on s.id = i.size_id
    left join products p on p.id = s.product_id
    left join categories c on c.id = p.category_id
    where l.shopper_id = ${shopperId} and l.gift_box_id is not null
    group by l.id, b.id
    order by l.id`;

  const boxes: CartBox[] = boxRows.map((r) => {
    const setting: GiftBoxSetting | undefined = settings.giftBoxes.find((g) => g.key === r.box_key);
    const jarRows = r.jars as Row[];
    const jars: CartBoxJar[] = jarRows.map((j) => ({ name: j.name, sizeLabel: j.label, qty: Number(j.qty), pricePaise: Number(j.price) }));
    let unavailableNote: string | null = null;
    if (!setting) unavailableNote = "No longer available";
    else if (jarRows.length === 0) unavailableNote = "No longer available";
    else if (jarRows.some((j) => j.pstatus !== "published" || j.cstatus !== "visible" || j.active !== true)) unavailableNote = "No longer available";
    else if (jarRows.some((j) => Number(j.stock) < Number(j.qty))) unavailableNote = "A jar in this box is sold out";
    const available = unavailableNote === null;
    const linePaise = setting && available ? giftBoxPrice(setting, jars.flatMap((j) => Array.from({ length: j.qty }, () => ({ pricePaise: j.pricePaise })))) : 0;
    return { kind: "box", lineId: String(r.line_id), boxId: String(r.box_id), label: setting?.label ?? "Gift box", note: r.note, jars, available, unavailableNote, linePaise };
  });

  const saved = await savedCode(shopperId, sql);
  const codeRow = saved ? await findCode(saved, sql) : null;
  const lineTotals = [...items.filter((i) => i.available).map((i) => i.linePaise), ...boxes.filter((b) => b.available).map((b) => b.linePaise)];
  const pricing = priceCart({
    lineTotals,
    code: codeRow,
    freeDeliveryMinPaise: settings.freeDeliveryMinPaise,
    deliveryFeePaise: settings.deliveryFeePaise,
    now,
  });
  const codeProblem = saved && !codeRow ? "This code is not valid." : pricing.codeProblem;

  return {
    ...pricing,
    codeProblem,
    items,
    boxes,
    code: saved,
    codeApplied: pricing.discountPaise > 0,
    count: items.reduce((n, i) => n + i.requestedQty, 0) + boxes.length,
    freeDeliveryMinPaise: settings.freeDeliveryMinPaise,
    deliveryFeePaise: settings.deliveryFeePaise,
  };
}

/** Header number: counted units only. One cheap query. */
export async function cartCount(shopperId: string, sql: Sql = getSql()): Promise<number> {
  const [row] = await sql`select coalesce(sum(qty), 0)::int as n from cart_lines where shopper_id = ${shopperId}`;
  return Number(row?.n ?? 0);
}

// ---------------------------------------------------------------------------------------------
// Changing the cart. Everything takes ids and quantities only; prices and stock come from the database.
// ---------------------------------------------------------------------------------------------

const ID_RE = /^[1-9][0-9]{0,17}$/;
export const cleanId = (v: unknown): string | null => (typeof v === "string" && ID_RE.test(v.trim()) ? v.trim() : null);
export const cleanQty = (v: unknown): number | null => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!/^[0-9]{1,3}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= MAX_QTY ? n : null;
};

export type AddResult =
  | { ok: true; qty: number; clamped: boolean }
  | { ok: false; reason: "invalid" | "unavailable"; error: string };

/**
 * Adds `qty` of a size. One statement, so two people (or two taps) cannot beat the stock check:
 * the product must be published, its category visible, the size active and in stock, and the line total is held to
 * `min(MAX_QTY, stock)`. Quantity added to an existing line is added on top.
 */
export async function addToCart(shopperId: string, sizeId: unknown, qty: unknown, sql: Sql = getSql()): Promise<AddResult> {
  const id = cleanId(sizeId);
  const n = cleanQty(qty);
  if (!id || n === null) return { ok: false, reason: "invalid", error: `Choose a quantity from 1 to ${MAX_QTY}.` };
  // Only used to word the message ("we added fewer"); the limit itself is enforced inside the insert below.
  const [before] = await sql`select qty from cart_lines where shopper_id = ${shopperId} and size_id = ${id}`;
  const rows = await sql`
    insert into cart_lines (shopper_id, size_id, qty)
    select ${shopperId}, s.id, least(${n}::int, ${MAX_QTY}::int, s.stock)
    from product_sizes s
    join products p on p.id = s.product_id
    join categories c on c.id = p.category_id
    where s.id = ${id} and s.active and s.stock > 0 and p.status = 'published' and c.status = 'visible'
    on conflict (shopper_id, size_id) where size_id is not null
    do update set qty = least(cart_lines.qty + ${n}::int, ${MAX_QTY}::int, (select stock from product_sizes where id = excluded.size_id))
    returning qty`;
  if (!rows[0]) return { ok: false, reason: "unavailable", error: "Sorry, this size cannot be bought right now." };
  const total = Number(rows[0].qty);
  return { ok: true, qty: total, clamped: total < Number(before?.qty ?? 0) + n };
}

/** Sets a line's quantity (1 to 10, held to the stock). Only the shopper's own line can change. */
export async function setLineQty(shopperId: string, lineId: unknown, qty: unknown, sql: Sql = getSql()): Promise<boolean> {
  const id = cleanId(lineId);
  const n = cleanQty(qty);
  if (!id || n === null) return false;
  const rows = await sql`
    update cart_lines l set qty = greatest(1, least(${n}::int, ${MAX_QTY}::int, s.stock))
    from product_sizes s
    where l.id = ${id} and l.shopper_id = ${shopperId} and l.size_id = s.id
    returning l.id`;
  return rows.length > 0;
}

/** Removes a line. For a gift box line this removes the whole box (its rows go with it). */
export async function removeLine(shopperId: string, lineId: unknown, sql: Sql = getSql()): Promise<boolean> {
  const id = cleanId(lineId);
  if (!id) return false;
  return sql.begin(async (tx) => {
    const [line] = await tx`delete from cart_lines where id = ${id} and shopper_id = ${shopperId} returning gift_box_id`;
    if (!line) return false;
    if (line.gift_box_id) await tx`delete from gift_boxes where id = ${line.gift_box_id} and shopper_id = ${shopperId}`;
    return true;
  });
}
