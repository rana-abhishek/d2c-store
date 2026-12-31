import "server-only";
import { getSql } from "../db";
import { clientIp } from "../auth/client-ip";
import { rateLimit } from "../auth/rate-limit";
import { startAdminSession } from "./session";

/** Starts a session for the one demo viewer, found by its role and never by anything from the browser. */
export async function signInAsViewer(): Promise<{ ok: true } | { ok: false; error: string }> {
  const limit = await rateLimit(`viewer:ip:${await clientIp()}`, 20, 15 * 60);
  if (!limit.ok) return { ok: false, error: "Too many tries. Please wait a few minutes and try again." };
  const [row] = await getSql()`select id from admins where role = 'viewer' and active = true limit 1`;
  if (!row) return { ok: false, error: "The demo admin is not available right now." };
  await startAdminSession(String(row.id));
  return { ok: true };
}
