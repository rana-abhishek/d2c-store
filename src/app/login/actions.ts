"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { cleanNext } from "@/server/auth/next-path";
import { checkLogin } from "@/server/auth/credentials";
import { signInAsSampleShopper } from "@/server/auth/sample-shopper";
import { startSession } from "@/server/auth/session";

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const next = cleanNext(form.get("next"));
  const result = await checkLogin(form);
  if (!result.ok) return result.state;
  await startSession(result.shopperId);
  redirect(next);
}

/** "Try as sample shopper" on /login. Works as a plain form post. */
export async function trySampleShopper(_prev: FormState, form: FormData): Promise<FormState> {
  const next = cleanNext(form.get("next"));
  const result = await signInAsSampleShopper();
  if (!result.ok) return { error: result.error };
  redirect(next);
}
