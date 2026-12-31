"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { FormState } from "@/components/account/state";
import { addAddress, deleteAddress, setDefaultAddress, updateAddress } from "@/server/auth/addresses";
import { keyHash } from "@/server/auth/client-ip";
import { checkPassword, hashPassword, verifyPassword } from "@/server/auth/password";
import { rateLimit } from "@/server/auth/rate-limit";
import { currentToken, deleteOtherSessions, endSession, HINT_COOKIE, requireShopper, SESSION_COOKIE } from "@/server/auth/session";
import { deleteShopper, getPasswordHash, setPasswordHash } from "@/server/auth/shoppers";
import { isSeededShopper, SEEDED_REFUSAL } from "@/server/auth/sample-shopper";
import { parseAddress } from "@/server/auth/validate";

export async function logout(): Promise<void> {
  await endSession();
  redirect("/");
}

/** Add (no `id` field) or edit (`id` field) an address. */
export async function saveAddress(_prev: FormState, form: FormData): Promise<FormState> {
  const shopper = await requireShopper("/account");
  const { values, errors } = parseAddress(form);
  if (Object.keys(errors).length) return { fieldErrors: errors, values };
  const id = String(form.get("id") ?? "");
  if (id) {
    if (!(await updateAddress(shopper.id, id, values))) return { error: "We could not find that address.", values };
  } else if (!(await addAddress(shopper.id, values))) {
    return { error: "You can save up to 10 addresses. Delete one first.", values };
  }
  revalidatePath("/account");
  redirect("/account");
}

export async function removeAddress(form: FormData): Promise<void> {
  const shopper = await requireShopper("/account");
  await deleteAddress(shopper.id, String(form.get("id") ?? ""));
  revalidatePath("/account");
}

export async function makeDefaultAddress(form: FormData): Promise<void> {
  const shopper = await requireShopper("/account");
  await setDefaultAddress(shopper.id, String(form.get("id") ?? ""));
  revalidatePath("/account");
}

const SLOW_DOWN = "Too many tries. Please wait a few minutes and try again.";

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const shopper = await requireShopper("/account/password");
  if (await isSeededShopper(shopper.id)) return { error: SEEDED_REFUSAL };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const limit = await rateLimit(`password:shopper:${keyHash(shopper.id)}`, 10, 15 * 60);
  if (!limit.ok) return { error: SLOW_DOWN };
  const stored = await getPasswordHash(shopper.id);
  if (!stored || !(await verifyPassword(current, stored))) return { fieldErrors: { current: "That is not your current password." } };
  const problem = checkPassword(next);
  if (problem) return { fieldErrors: { next: problem } };
  await setPasswordHash(shopper.id, await hashPassword(next));
  // Everyone else holding this account is signed out; this browser stays signed in.
  await deleteOtherSessions(shopper.id, await currentToken());
  return { done: "Your password is changed. Any other devices were logged out." };
}

export async function deleteAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const shopper = await requireShopper("/account/delete");
  if (await isSeededShopper(shopper.id)) return { error: SEEDED_REFUSAL };
  const limit = await rateLimit(`password:shopper:${keyHash(shopper.id)}`, 10, 15 * 60);
  if (!limit.ok) return { error: SLOW_DOWN };
  const stored = await getPasswordHash(shopper.id);
  if (stored) {
    const password = String(form.get("password") ?? "");
    if (!(await verifyPassword(password, stored))) return { fieldErrors: { password: "That is not your password." } };
  } else if (String(form.get("confirm") ?? "").trim() !== "DELETE") {
    // A Google-only account has no password, so typing DELETE is the confirmation.
    return { fieldErrors: { confirm: "Type DELETE in capital letters to confirm." } };
  }
  await deleteShopper(shopper.id);
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(HINT_COOKIE);
  redirect("/");
}
