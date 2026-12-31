import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { verifyPassword } from "../src/server/auth/password";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

it("adds one demo viewer whose password can never match", async () => {
  const rows = await sql`select password_hash from admins where role = 'viewer'`;
  expect(rows).toHaveLength(1);
  expect(await verifyPassword("!", rows[0]!.password_hash)).toBe(false);
});
