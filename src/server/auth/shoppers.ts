import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";

export class DuplicateEmailError extends Error {}

/** Email must already be trimmed and lower-cased. The unique index makes a duplicate fail whatever its case. */
export async function createShopper(
  input: { email: string; name: string; passwordHash: string },
  sql: Sql = getSql(),
): Promise<string> {
  try {
    const [row] = await sql`insert into shoppers (email, name, password_hash) values (${input.email}, ${input.name}, ${input.passwordHash}) returning id`;
    return String(row?.id);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new DuplicateEmailError();
    throw e;
  }
}

export async function findShopperForLogin(email: string, sql: Sql = getSql()) {
  const [row] = await sql`select id, password_hash from shoppers where lower(email) = ${email.toLowerCase()}`;
  return row ? { id: String(row.id), passwordHash: (row.password_hash as string | null) ?? null } : null;
}

export async function getPasswordHash(shopperId: string, sql: Sql = getSql()): Promise<string | null> {
  const [row] = await sql`select password_hash from shoppers where id = ${shopperId}`;
  return row?.password_hash ?? null;
}

export async function setPasswordHash(shopperId: string, passwordHash: string, sql: Sql = getSql()): Promise<void> {
  await sql`update shoppers set password_hash = ${passwordHash} where id = ${shopperId}`;
}

/** Removes the shopper. The database cascades to sessions, addresses and the cart. */
export async function deleteShopper(shopperId: string, sql: Sql = getSql()): Promise<void> {
  await sql`delete from shoppers where id = ${shopperId}`;
}

export type GoogleLink = { ok: true; shopperId: string } | { ok: false; reason: "seeded" };

/**
 * Finds or makes the shopper for a verified Google email, in one transaction. Store emails are never verified, so a
 * verified Google email takes over an existing password account: the password is removed and every session is deleted.
 * Seeded (sample and fixture) shoppers are refused and left untouched. Only `shoppers` and `shopper_sessions` are used.
 */
export async function linkGoogleShopper(profile: { email: string; name: string }, sql: Sql = getSql()): Promise<GoogleLink> {
  const email = profile.email.trim().toLowerCase();
  for (let attempt = 0; ; attempt++) {
    try {
      return await sql.begin(async (tx) => {
        const [row] = await tx`select id, seed_role from shoppers where lower(email) = ${email} for update`;
        if (row) {
          if (row.seed_role != null) return { ok: false as const, reason: "seeded" as const };
          await tx`update shoppers set password_hash = null where id = ${row.id}`;
          await tx`delete from shopper_sessions where shopper_id = ${row.id}`;
          return { ok: true as const, shopperId: String(row.id) };
        }
        const [made] = await tx`insert into shoppers (email, name, password_hash) values (${email}, ${profile.name}, null) returning id`;
        return { ok: true as const, shopperId: String(made?.id) };
      });
    } catch (e) {
      // Two sign-ins for a new email at once: the loser retries and links to the winner's row.
      if ((e as { code?: string }).code === "23505" && attempt === 0) continue;
      throw e;
    }
  }
}
