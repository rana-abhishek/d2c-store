"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { clientIp, keyHash } from "@/server/auth/client-ip";
import { cleanNext } from "@/server/auth/next-path";
import { dummyVerify, verifyPassword } from "@/server/auth/password";
import { rateLimit } from "@/server/auth/rate-limit";
import { startSession } from "@/server/auth/session";
import { findShopperForLogin } from "@/server/auth/shoppers";
import { cleanEmail } from "@/server/auth/validate";

const WRONG = "That email and password don’t match";
const SLOW_DOWN = "Too many tries. Please wait a few minutes and try again.";

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  const next = cleanNext(form.get("next"));
  const values = { email };

  const [byIp, byEmail] = await Promise.all([
    rateLimit(`login:ip:${await clientIp()}`, 10, 15 * 60),
    rateLimit(`login:email:${keyHash(email)}`, 10, 15 * 60),
  ]);
  if (!byIp.ok || !byEmail.ok) return { error: SLOW_DOWN, values };

  const found = email && email.length <= 254 ? await findShopperForLogin(email) : null;
  // An unknown email still pays for a hash, so the two failures take the same time.
  const ok = found ? await verifyPassword(password, found.passwordHash) : await dummyVerify(password);
  if (!found || !ok) return { error: WRONG, hint: "Check both and try again.", values };

  await startSession(found.id);
  redirect(next);
}
