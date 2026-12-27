import type { Sql } from "postgres";

export class OwnerExistsError extends Error {
  constructor() {
    super("An owner already exists. Use --force-add to add another one.");
  }
}
export class EmailTakenError extends Error {
  constructor() {
    super("An admin with this email already exists.");
  }
}

/** Inserts an owner. Refuses when one exists unless `forceAdd`. Used by `scripts/create-owner.mts`; never reachable from a page. */
export async function insertOwner(
  sql: Sql,
  input: { email: string; name: string; passwordHash: string; forceAdd?: boolean },
): Promise<string> {
  return sql.begin(async (tx) => {
    // Serialise two scripts running at once, so "no owner yet" cannot be true for both.
    await tx`select pg_advisory_xact_lock(7331)`;
    if (!input.forceAdd) {
      const [count] = await tx`select count(*)::int as n from admins where role = 'owner' and active = true`;
      if (count?.n > 0) throw new OwnerExistsError();
    }
    const [taken] = await tx`select 1 from admins where lower(email) = ${input.email}`;
    if (taken) throw new EmailTakenError();
    const [row] = await tx`
      insert into admins (email, name, role, password_hash) values (${input.email}, ${input.name}, 'owner', ${input.passwordHash})
      returning id`;
    return String(row?.id);
  });
}
