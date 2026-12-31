"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AddState, CodeState } from "@/components/cart/state";
import { checkLogin, checkSignup } from "@/server/auth/credentials";
import { rateLimit } from "@/server/auth/rate-limit";
import { cleanNext } from "@/server/auth/next-path";
import { signInAsSampleShopper } from "@/server/auth/sample-shopper";
import { getShopper, startSession } from "@/server/auth/session";
import { addToCart, cartCount, getCart, removeLine, setLineQty, type AddResult } from "@/server/cart";
import { checkCode, CODE_MAX_LENGTH, findCode, normalizeCode, saveCode } from "@/server/discount";

async function added(shopperId: string, r: AddResult): Promise<AddState> {
  if (!r.ok) return { status: "error", message: r.error };
  const count = await cartCount(shopperId);
  return {
    status: "added",
    count,
    message: r.clamped ? `Only ${r.qty} can be in your cart, so that is what we kept.` : "Added to your cart.",
  };
}

/**
 * "Add to cart" for a logged-in shopper. The browser sends a size id and a quantity, nothing else is trusted.
 * Without JavaScript a logged-out visitor is sent to the login page and brought back to `next`.
 */
export async function addToCartAction(_prev: AddState, form: FormData): Promise<AddState> {
  const next = cleanNext(form.get("next"), "/shop");
  const shopper = await getShopper();
  if (!shopper) {
    if (form.get("js") === "1") return { status: "login" };
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  return added(shopper.id, await addToCart(shopper.id, form.get("sizeId"), form.get("qty")));
}

/** The login panel: log in or create the account (same checks and limits as the pages), then add the item. */
export async function loginAndAdd(_prev: AddState, form: FormData): Promise<AddState> {
  const result = form.get("mode") === "create" ? await checkSignup(form) : await checkLogin(form);
  if (!result.ok) return { status: "login", form: result.state };
  await startSession(result.shopperId);
  return added(result.shopperId, await addToCart(result.shopperId, form.get("sizeId"), form.get("qty")));
}

/** The login panel's "Try as sample shopper": starts the shared demo session, then adds the item as usual. */
export async function sampleAndAdd(_prev: AddState, form: FormData): Promise<AddState> {
  const result = await signInAsSampleShopper();
  if (!result.ok) return { status: "login", form: { error: result.error } };
  return added(result.shopperId, await addToCart(result.shopperId, form.get("sizeId"), form.get("qty")));
}

export async function setQtyAction(form: FormData): Promise<void> {
  const shopper = await getShopper();
  if (!shopper) redirect("/login?next=%2Fcart");
  await setLineQty(shopper.id, form.get("lineId"), form.get("qty"));
  revalidatePath("/cart");
}

export async function removeLineAction(form: FormData): Promise<void> {
  const shopper = await getShopper();
  if (!shopper) redirect("/login?next=%2Fcart");
  await removeLine(shopper.id, form.get("lineId"));
  revalidatePath("/cart");
}

/** Saves the code on the shopper only when it works for the cart as it is now. It is checked again on every render. */
export async function applyCodeAction(_prev: CodeState, form: FormData): Promise<CodeState> {
  const shopper = await getShopper();
  if (!shopper) redirect("/login?next=%2Fcart");
  const code = normalizeCode(form.get("code"));
  if (!code) return { error: "Enter a code.", value: "" };
  // Stops guessing codes one by one.
  const limit = await rateLimit(`code:shopper:${shopper.id}`, 20, 15 * 60);
  if (!limit.ok) return { error: "Too many tries. Wait a few minutes and try again.", value: code };
  const row = code.length <= CODE_MAX_LENGTH ? await findCode(code) : null;
  if (!row) return { error: "We do not recognise that code.", value: code };
  const cart = await getCart(shopper.id);
  const check = checkCode(row, cart.subtotalPaise, new Date());
  if (!check.ok) return { error: check.reason, value: code };
  await saveCode(shopper.id, code);
  revalidatePath("/cart");
  return { done: `${code} applied.` };
}

export async function removeCodeAction(): Promise<void> {
  const shopper = await getShopper();
  if (!shopper) redirect("/login?next=%2Fcart");
  await saveCode(shopper.id, null);
  revalidatePath("/cart");
}
