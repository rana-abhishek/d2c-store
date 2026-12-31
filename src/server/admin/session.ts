import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { hashToken } from "../auth/session";

/** Own cookie and own table, so a shopper session can never open the admin site. Only the path `/admin` receives it. */
export const ADMIN_COOKIE = "kl_admin";
export const ADMIN_SESSION_HOURS = 12;

/** `viewer` is the public demo account: it can look, never change (see `refuseViewer`). */
export type AdminRole = "owner" | "admin" | "viewer";
export type Admin = { id: string; email: string; name: string; role: AdminRole };

export async function insertAdminSession(adminId: string, sql: Sql = getSql()): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await sql`
    insert into admin_sessions (admin_id, token_hash, expires_at)
    values (${adminId}, ${hashToken(token)}, now() + make_interval(hours => ${ADMIN_SESSION_HOURS}))`;
  return token;
}

/**
 * The admin for a token, or null when the token is unknown or expired, or the admin is deactivated or deleted.
 * Joined to `admins` and checked on every request, so removing an admin locks them out at once.
 */
export async function findAdminByToken(token: string, sql: Sql = getSql()): Promise<Admin | null> {
  if (!token || token.length > 200) return null;
  const [row] = await sql`
    select a.id, a.email, a.name, a.role
    from admin_sessions t join admins a on a.id = t.admin_id
    where t.token_hash = ${hashToken(token)} and t.expires_at > now() and a.active = true`;
  return row ? { id: String(row.id), email: row.email, name: row.name, role: row.role as AdminRole } : null;
}

export async function deleteAdminSessionByToken(token: string, sql: Sql = getSql()): Promise<void> {
  await sql`delete from admin_sessions where token_hash = ${hashToken(token)}`;
}

/** Starts a session and sets the cookie. Call from a server action. Also sweeps expired rows. */
export async function startAdminSession(adminId: string): Promise<void> {
  const token = await insertAdminSession(adminId);
  void getSql()`delete from admin_sessions where expires_at <= now()`.catch(() => {});
  (await cookies()).set(ADMIN_COOKIE, token, {
    path: "/admin",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_HOURS * 60 * 60,
  });
}

export async function endAdminSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await deleteAdminSessionByToken(token);
  jar.set(ADMIN_COOKIE, "", { path: "/admin", maxAge: 0 });
}

/** The logged-in admin or null. One database check per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return token ? findAdminByToken(token) : null;
});
