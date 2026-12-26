import type { Sql } from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { migrate } from "../src/server/migrate";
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

it("applies each migration once", async () => {
  expect(await migrate(sql)).toEqual([]);
});

it("keeps every public table locked: row level security on, no policies, no public API access", async () => {
  await sql`create table default_grants_probe (id int)`;
  const open = await sql`
    select c.relname from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and c.relname <> 'default_grants_probe'
      and (not c.relrowsecurity or exists (select 1 from pg_policy p where p.polrelid = c.oid))`;
  const granted = await sql`
    select c.relname, r.rolname from pg_class c cross join pg_roles r
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm') and r.rolname in ('anon', 'authenticated')
      and has_table_privilege(r.oid, c.oid, 'select, insert, update, delete')`;
  const counted = await sql`select count(*)::int as n from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and relname <> 'default_grants_probe'`;
  expect(counted[0]?.n).toBeGreaterThanOrEqual(17); // schema_migrations plus the 16 store tables, so the checks above are not vacuous
  expect(open).toHaveLength(0);
  expect(granted).toHaveLength(0);
});
