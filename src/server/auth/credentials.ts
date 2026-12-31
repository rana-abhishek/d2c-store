import "server-only";
import type { FormState } from "@/components/account/state";
import { clientIp, keyHash } from "./client-ip";
import { checkPassword, dummyVerify, hashPassword, verifyPassword } from "./password";
import { rateLimit } from "./rate-limit";
import { createShopper, DuplicateEmailError, findShopperForLogin } from "./shoppers";
import { checkEmail, checkName, cleanEmail, cleanText } from "./validate";

/**
 * The checks behind "log in" and "create account", shared by the two pages and by the login panel at "Add to cart".
 * They check, rate limit and (for sign-up) save the shopper, but do not start a session or redirect: the caller does that.
 */
export type AuthResult = { ok: true; shopperId: string } | { ok: false; state: FormState };

const WRONG = "That email and password don’t match";
const SLOW_DOWN = "Too many tries. Please wait a few minutes and try again.";

export async function checkLogin(form: FormData): Promise<AuthResult> {
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  const values = { email };

  const [byIp, byEmail] = await Promise.all([
    rateLimit(`login:ip:${await clientIp()}`, 10, 15 * 60),
    rateLimit(`login:email:${keyHash(email)}`, 10, 15 * 60),
  ]);
  if (!byIp.ok || !byEmail.ok) return { ok: false, state: { error: SLOW_DOWN, values } };

  const found = email && email.length <= 254 ? await findShopperForLogin(email) : null;
  // An unknown email still pays for a hash, so the two failures take the same time.
  // A seeded shopper has no password, so it fails the same way.
  const ok = found?.passwordHash ? await verifyPassword(password, found.passwordHash) : await dummyVerify(password);
  if (!found || !ok) return { ok: false, state: { error: WRONG, hint: "Check both and try again.", values } };
  return { ok: true, shopperId: found.id };
}

export async function checkSignup(form: FormData): Promise<AuthResult> {
  const name = cleanText(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") ?? "");
  const values = { name, email };

  const limit = await rateLimit(`signup:ip:${await clientIp()}`, 10, 60 * 60);
  if (!limit.ok) return { ok: false, state: { error: "Too many tries. Please wait a while and try again.", values } };

  const fieldErrors: NonNullable<FormState["fieldErrors"]> = {};
  const nameError = checkName(name);
  if (nameError) fieldErrors.name = nameError;
  const emailError = checkEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = checkPassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (Object.keys(fieldErrors).length) return { ok: false, state: { fieldErrors, values } };

  try {
    return { ok: true, shopperId: await createShopper({ email, name, passwordHash: await hashPassword(password) }) };
  } catch (e) {
    if (e instanceof DuplicateEmailError) {
      return { ok: false, state: { fieldErrors: { email: "There is already an account with this email. Try logging in." }, values } };
    }
    throw e;
  }
}
