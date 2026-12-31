import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { cleanNext } from "./next-path";

export const SESSION_COOKIE = "kl_session";
/** Readable by scripts on purpose and holds no secret: it only lets the header say "Account" without making pages dynamic. */
export const HINT_COOKIE = "kl_in";
export const SESSION_DAYS = 30;

export type Shopper = { id: string; email: string; name: string; phone: string; seedRole: string | null };

export function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Fail closed: a real deployment never signs sessions with a missing or weak key.
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return "development-only-secret-not-for-production-use";
}

/** Only this hash is stored, so a database leak cannot be replayed as cookies. */
export function hashToken(token: string): string {
  return createHmac("sha256", secret()).update(token).digest("hex");
}

/** Database part of creating a session. Returns the raw token for the cookie. */
export async function insertSession(shopperId: string, sql: Sql = getSql()): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await sql`
    insert into shopper_sessions (shopper_id, token_hash, expires_at)
    values (${shopperId}, ${hashToken(token)}, now() + make_interval(days => ${SESSION_DAYS}))`;
  return token;
}

/** The shopper for a token, or null when unknown or expired. Checked against the database every time. */
export async function findShopperByToken(token: string, sql: Sql = getSql()): Promise<Shopper | null> {
  if (!token || token.length > 200) return null;
  const [row] = await sql`
    select s.id, s.email, s.name, s.phone, s.seed_role
    from shopper_sessions t join shoppers s on s.id = t.shopper_id
    where t.token_hash = ${hashToken(token)} and t.expires_at > now()`;
  return row ? { id: String(row.id), email: row.email, name: row.name, phone: row.phone, seedRole: row.seed_role ?? null } : null;
}

export async function deleteSessionByToken(token: string, sql: Sql = getSql()): Promise<void> {
  await sql`delete from shopper_sessions where token_hash = ${hashToken(token)}`;
}

/** Signs a shopper out everywhere except the session whose token is `keepToken`. Also sweeps expired rows. */
export async function deleteOtherSessions(shopperId: string, keepToken: string | undefined, sql: Sql = getSql()): Promise<void> {
  const keep = keepToken ? hashToken(keepToken) : "";
  await sql`delete from shopper_sessions where shopper_id = ${shopperId} and token_hash <> ${keep}`;
  await sql`delete from shopper_sessions where expires_at <= now()`;
}

const cookieBase = () => ({
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
});

/** Starts a session and sets the cookies. Call from a server action or route handler. */
export async function startSession(shopperId: string): Promise<void> {
  const token = await insertSession(shopperId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { ...cookieBase(), httpOnly: true });
  jar.set(HINT_COOKIE, "1", { ...cookieBase(), httpOnly: false });
}

export async function currentToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Deletes the session row and both cookies. */
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSessionByToken(token);
  jar.delete(SESSION_COOKIE);
  jar.delete(HINT_COOKIE);
}

/** The logged-in shopper or null. One database check per request. */
export const getShopper = cache(async (): Promise<Shopper | null> => {
  const token = await currentToken();
  return token ? findShopperByToken(token) : null;
});

/** For pages and actions that need a login: sends visitors to `/login?next=…`. */
export async function requireShopper(next: string): Promise<Shopper> {
  const shopper = await getShopper();
  if (!shopper) redirect(`/login?next=${encodeURIComponent(cleanNext(next))}`);
  return shopper;
}
