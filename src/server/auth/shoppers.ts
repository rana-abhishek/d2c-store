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
