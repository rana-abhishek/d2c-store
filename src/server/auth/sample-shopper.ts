import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";
import { clientIp } from "./client-ip";
import { rateLimit } from "./rate-limit";
import { startSession } from "./session";

/** What a seeded shopper sees when it tries to change or delete itself. */
export const SEEDED_REFUSAL = "This is a shared demo account, so this is turned off for it.";

/** The one sample shopper, found by its role and never by an email from the browser. */
export async function findSampleShopperId(sql: Sql = getSql()): Promise<string | null> {
  const [row] = await sql`select id from shoppers where seed_role = 'sample_shopper'`;
  return row ? String(row.id) : null;
}

/** True for the sample shopper and the fixture shoppers made by the seed. Their accounts cannot be changed, deleted or linked. */
export async function isSeededShopper(shopperId: string, sql: Sql = getSql()): Promise<boolean> {
  const [row] = await sql`select seed_role from shoppers where id = ${shopperId}`;
  return row?.seed_role != null;
}

export type SampleSignIn = { ok: true; shopperId: string } | { ok: false; error: string };

/** Rate limits by IP, then starts a shopper session for the sample shopper. Logs nothing personal. */
export async function signInAsSampleShopper(): Promise<SampleSignIn> {
  const limit = await rateLimit(`sample:ip:${await clientIp()}`, 20, 15 * 60);
  if (!limit.ok) return { ok: false, error: "Too many tries. Please wait a few minutes and try again." };
  const id = await findSampleShopperId();
  if (!id) return { ok: false, error: "The sample shopper is not available right now. Please log in or create an account." };
  await startSession(id);
  return { ok: true, shopperId: id };
}
