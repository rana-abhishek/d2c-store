"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { clientIp } from "@/server/auth/client-ip";
import { cleanNext } from "@/server/auth/next-path";
import { checkPassword, hashPassword } from "@/server/auth/password";
import { rateLimit } from "@/server/auth/rate-limit";
import { startSession } from "@/server/auth/session";
import { createShopper, DuplicateEmailError } from "@/server/auth/shoppers";
import { checkEmail, checkName, cleanEmail, cleanText } from "@/server/auth/validate";

export async function createAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const name = cleanText(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  const next = cleanNext(form.get("next"));
  const values = { name, email };

  const limit = await rateLimit(`signup:ip:${await clientIp()}`, 10, 60 * 60);
  if (!limit.ok) return { error: "Too many tries. Please wait a while and try again.", values };

  const fieldErrors: NonNullable<FormState["fieldErrors"]> = {};
  const nameError = checkName(name);
  if (nameError) fieldErrors.name = nameError;
  const emailError = checkEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = checkPassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  let id: string;
  try {
    id = await createShopper({ email, name, passwordHash: await hashPassword(password) });
  } catch (e) {
    if (e instanceof DuplicateEmailError) return { fieldErrors: { email: "There is already an account with this email. Try logging in." }, values };
    throw e;
  }
  await startSession(id);
  redirect(next);
}
