"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { cleanNext } from "@/server/auth/next-path";
import { checkSignup } from "@/server/auth/credentials";
import { startSession } from "@/server/auth/session";

export async function createAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const next = cleanNext(form.get("next"));
  const result = await checkSignup(form);
  if (!result.ok) return result.state;
  await startSession(result.shopperId);
  redirect(next);
}
