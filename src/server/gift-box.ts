"use server";

import { redirect } from "next/navigation";
import { giftBoxHref, parseGiftSelection } from "@/lib/gift-selection";
import { requireShopper } from "./auth/session";
import { getSql } from "./db";
import { addGiftBoxToCart } from "./gift-box-write";
import { getGiftBoxes } from "./settings";

/** The finish button. Reads only the box key, the jar ids and the note from the form; any price field is ignored. */
export async function finishGiftBox(form: FormData): Promise<void> {
  const boxes = await getGiftBoxes();
  const sel = parseGiftSelection(form, boxes);
  const back = giftBoxHref(sel);
  const shopper = await requireShopper(back);
  const result = await addGiftBoxToCart(getSql(), shopper.id, sel, boxes);
  if (!result.ok) redirect(giftBoxHref(sel, { error: result.code }));
  redirect("/cart");
}
