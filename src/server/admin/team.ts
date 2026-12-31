import type { Sql, TransactionSql } from "postgres";
import { checkPassword, hashPassword } from "../auth/password";
import { checkEmail, checkName, cleanEmail, cleanText } from "../auth/validate";

export type TeamMember = { id: string; email: string; name: string; role: "owner" | "admin"; active: boolean; createdAt: Date };
export type TeamResult = { ok: true } | { ok: false; error: string };

export const LAST_OWNER = "There must always be one owner. Make someone else an owner first.";
const NOT_FOUND = "That person was not found.";
const EMAIL_TAKEN = "Someone with this email is already on the team.";

export async function listTeam(sql: Sql): Promise<TeamMember[]> {
  const rows = await sql`select id, email, name, role, active, created_at from admins where role <> 'viewer' order by active desc, role, lower(name)`;
  return rows.map((r) => ({
    id: String(r.id), email: r.email, name: r.name, role: r.role === "owner" ? "owner" : "admin", active: r.active, createdAt: r.created_at,
  }));
}

export async function addMember(
  sql: Sql,
  input: { email: unknown; name: unknown; role: unknown; password: unknown },
): Promise<TeamResult & { fieldErrors?: Record<string, string> }> {
  const email = cleanEmail(input.email);
  const name = cleanText(input.name);
  const password = typeof input.password === "string" ? input.password : "";
  const fieldErrors: Record<string, string> = {};
  const e = checkEmail(email);
  if (e) fieldErrors.email = e;
  const n = checkName(name);
  if (n) fieldErrors.name = n;
  const p = checkPassword(password);
  if (p) fieldErrors.password = p;
  if (input.role !== "owner" && input.role !== "admin") fieldErrors.role = "Choose a role.";
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  const hash = await hashPassword(password);
  const [taken] = await sql`select id, active from admins where lower(email) = ${email}`;
  if (taken && !taken.active) {
    // Adding a removed person again brings them back with the new role and password.
    await sql.begin(async (tx) => {
      await tx`update admins set name = ${name}, role = ${String(input.role)}, password_hash = ${hash}, active = true where id = ${taken.id}`;
      await tx`delete from admin_sessions where admin_id = ${taken.id}`;
    });
    return { ok: true };
  }
  if (taken) return { ok: false, error: EMAIL_TAKEN, fieldErrors: { email: EMAIL_TAKEN } };
  try {
    await sql`insert into admins (email, name, role, password_hash) values (${email}, ${name}, ${String(input.role)}, ${hash})`;
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return { ok: false, error: EMAIL_TAKEN, fieldErrors: { email: EMAIL_TAKEN } };
    throw err;
  }
  return { ok: true };
}

/** Sets a new password and signs the person out everywhere. Works on a deactivated person too, but does not reactivate. */
export async function resetPassword(sql: Sql, id: string, password: unknown): Promise<TeamResult> {
  const pw = typeof password === "string" ? password : "";
  const problem = checkPassword(pw);
  if (problem) return { ok: false, error: problem };
  const hash = await hashPassword(pw);
  return sql.begin(async (tx) => {
    const [row] = await tx`update admins set password_hash = ${hash} where id = ${id} and role <> 'viewer' returning id`;
    if (!row) return { ok: false as const, error: NOT_FOUND };
    await tx`delete from admin_sessions where admin_id = ${id}`;
    return { ok: true as const };
  });
}

/**
 * Locks every active owner row (a fixed order, so two requests queue instead of deadlocking), then checks that
 * someone else would still be an active owner. Two owners removing each other at once: the second sees the first's result.
 */
async function lockOwnersAndCheck(tx: TransactionSql, id: string): Promise<TeamResult | null> {
  const owners = await tx`select id from admins where role = 'owner' and active = true order by id for update`;
  const target = await tx`select id, role, active from admins where id = ${id} and role <> 'viewer' for update`;
  const t = target[0];
  if (!t) return { ok: false, error: NOT_FOUND };
  const remaining = owners.filter((o) => String(o.id) !== id).length;
  if (t.role === "owner" && t.active && remaining === 0) return { ok: false, error: LAST_OWNER };
  return null;
}

/** Deactivates (keeps the row, so order history stays understandable) and deletes every session at once. */
export async function removeMember(sql: Sql, id: string): Promise<TeamResult> {
  return sql.begin(async (tx) => {
    const blocked = await lockOwnersAndCheck(tx, id);
    if (blocked) return blocked;
    await tx`update admins set active = false where id = ${id}`;
    await tx`delete from admin_sessions where admin_id = ${id}`;
    return { ok: true as const };
  });
}

export async function changeRole(sql: Sql, id: string, role: unknown): Promise<TeamResult> {
  if (role !== "owner" && role !== "admin") return { ok: false, error: "Choose a role." };
  return sql.begin(async (tx) => {
    if (role === "admin") {
      const blocked = await lockOwnersAndCheck(tx, id);
      if (blocked) return blocked;
    } else {
      const [t] = await tx`select id from admins where id = ${id} and role <> 'viewer' for update`;
      if (!t) return { ok: false as const, error: NOT_FOUND };
    }
    await tx`update admins set role = ${role} where id = ${id}`;
    return { ok: true as const };
  });
}
