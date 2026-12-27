"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { cleanNext } from "@/server/auth/next-path";
import { checkLogin } from "@/server/auth/credentials";
import { startSession } from "@/server/auth/session";

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const next = cleanNext(form.get("next"));
  const result = await checkLogin(form);
  if (!result.ok) return result.state;
  await startSession(result.shopperId);
  redirect(next);
}
