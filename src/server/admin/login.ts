import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { keyHash } from "../auth/client-ip";
import { dummyVerify, verifyPassword } from "../auth/password";
import { rateLimit } from "../auth/rate-limit";
import { cleanEmail } from "../auth/validate";

export type AdminLoginResult = { ok: true; adminId: string } | { ok: false; error: string; email: string };

export const WRONG = "That email and password don’t match";
export const SLOW_DOWN = "Too many tries. Please wait a few minutes and try again.";
const LIMIT = 8;
const WINDOW_S = 15 * 60;

/**
 * Checks an admin login. Rate limited per IP and per email. A wrong email, a wrong password and a deactivated
 * admin all give the same message and take about the same time.
 */
export async function authenticateAdmin(rawEmail: unknown, rawPassword: unknown, ip: string, sql: Sql = getSql()): Promise<AdminLoginResult> {
  const email = cleanEmail(rawEmail);
  const password = typeof rawPassword === "string" ? rawPassword : "";
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`admin-login:ip:${ip}`, LIMIT, WINDOW_S, sql),
    rateLimit(`admin-login:email:${keyHash(email)}`, LIMIT, WINDOW_S, sql),
  ]);
  if (!byIp.ok || !byEmail.ok) return { ok: false, error: SLOW_DOWN, email };

  const [row] = email && email.length <= 254
    ? await sql`select id, password_hash, active from admins where lower(email) = ${email}`
    : [];
  const ok = row ? await verifyPassword(password, row.password_hash) : await dummyVerify(password);
  if (!row || !ok || !row.active) return { ok: false, error: WRONG, email };
  return { ok: true, adminId: String(row.id) };
}
