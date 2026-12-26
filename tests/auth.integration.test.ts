import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { addAddress, ADDRESS_MAX, deleteAddress, getAddress, listAddresses, setDefaultAddress, updateAddress } from "../src/server/auth/addresses";
import { rateLimit } from "../src/server/auth/rate-limit";
import { deleteOtherSessions, deleteSessionByToken, findShopperByToken, hashToken, insertSession } from "../src/server/auth/session";
import { createShopper, deleteShopper, DuplicateEmailError, findShopperForLogin } from "../src/server/auth/shoppers";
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
beforeEach(async () => {
  await sql`truncate shoppers, rate_limits restart identity cascade`;
});

const make = (email = "meera@example.com") => createShopper({ email, name: "Meera", passwordHash: "h" }, sql);
const addr = (n = "A") => ({ recipient: n, phone: "9876543210", line1: "1 Road", line2: "", city: "Pune", state: "MH", pin: "411001" });

it("stores only a keyed hash of the session token", async () => {
  const id = await make();
  const token = await insertSession(id, sql);
  const [row] = await sql`select token_hash from shopper_sessions`;
  expect(row?.token_hash).toBe(hashToken(token));
  expect(row?.token_hash).not.toContain(token);
  expect((await findShopperByToken(token, sql))?.email).toBe("meera@example.com");
});

it("refuses unknown, expired and deleted sessions", async () => {
  const id = await make();
  expect(await findShopperByToken("not-a-real-token", sql)).toBeNull();
  const token = await insertSession(id, sql);
  await sql`update shopper_sessions set expires_at = now() - interval '1 second'`;
  expect(await findShopperByToken(token, sql)).toBeNull();
  await sql`update shopper_sessions set expires_at = now() + interval '1 day'`;
  expect(await findShopperByToken(token, sql)).not.toBeNull();
  await deleteSessionByToken(token, sql);
  expect(await findShopperByToken(token, sql)).toBeNull();
});

it("lasts 30 days", async () => {
  await insertSession(await make(), sql);
  const [row] = await sql`select extract(epoch from (expires_at - created_at)) / 86400 as days from shopper_sessions`;
  expect(Math.round(Number(row?.days))).toBe(30);
});

it("changing the password signs out the other sessions only", async () => {
  const id = await make();
  const other = await make("other@example.com");
  const keep = await insertSession(id, sql);
  const gone = await insertSession(id, sql);
  const stays = await insertSession(other, sql);
  await deleteOtherSessions(id, keep, sql);
  expect(await findShopperByToken(keep, sql)).not.toBeNull();
  expect(await findShopperByToken(gone, sql)).toBeNull();
  expect(await findShopperByToken(stays, sql)).not.toBeNull();
});

it("refuses a duplicate email whatever its case", async () => {
  await make("meera@example.com");
  await expect(make("meera@example.com")).rejects.toBeInstanceOf(DuplicateEmailError);
  // The database itself also refuses upper case and a mixed-case duplicate.
  await expect(sql`insert into shoppers (email, name, password_hash) values ('MEERA@example.com', 'x', 'h')`).rejects.toThrow();
  expect((await findShopperForLogin("Meera@Example.com", sql))?.id).toBeDefined();
});

it("deleting an account removes its addresses and sessions", async () => {
  const id = await make();
  const other = await make("other@example.com");
  await addAddress(id, addr(), sql);
  await insertSession(id, sql);
  await addAddress(other, addr("B"), sql);
  await insertSession(other, sql);
  await deleteShopper(id, sql);
  expect(await sql`select 1 from addresses where shopper_id = ${id}`).toHaveLength(0);
  expect(await sql`select 1 from shopper_sessions where shopper_id = ${id}`).toHaveLength(0);
  expect(await sql`select 1 from addresses`).toHaveLength(1);
  expect(await sql`select 1 from shopper_sessions`).toHaveLength(1);
});

it("counts rate-limit attempts, per key, and stops past the limit", async () => {
  const results = [];
  for (let i = 0; i < 4; i++) results.push((await rateLimit("k1", 3, 900, sql)).ok);
  expect(results).toEqual([true, true, true, false]);
  expect((await rateLimit("k2", 3, 900, sql)).ok).toBe(true);
});

it("counts atomically under parallel attempts", async () => {
  const res = await Promise.all(Array.from({ length: 20 }, () => rateLimit("race", 5, 900, sql)));
  expect(res.filter((r) => r.ok)).toHaveLength(5);
  expect(Math.max(...res.map((r) => r.count))).toBe(20);
});

it("starts a new count in the next window", async () => {
  await rateLimit("w", 1, 900, sql);
  expect((await rateLimit("w", 1, 900, sql)).ok).toBe(false);
  await sql`update rate_limits set window_start = window_start - interval '15 minutes' where key = 'w'`;
  const again = await rateLimit("w", 1, 900, sql);
  expect(again.ok).toBe(true);
  expect(again.retryAfterSeconds).toBeGreaterThan(0);
  expect(again.retryAfterSeconds).toBeLessThanOrEqual(900);
});

it("keeps one default address and only touches the owner's addresses", async () => {
  const id = await make();
  const other = await make("other@example.com");
  await addAddress(id, addr("A"), sql);
  await addAddress(id, addr("B"), sql);
  await addAddress(other, addr("C"), sql);
  let list = await listAddresses(id, sql);
  expect(list.map((a) => [a.recipient, a.isDefault])).toEqual([["A", true], ["B", false]]);
  await setDefaultAddress(id, list[1]!.id, sql);
  list = await listAddresses(id, sql);
  expect(list.map((a) => [a.recipient, a.isDefault])).toEqual([["B", true], ["A", false]]);

  const theirs = (await listAddresses(other, sql))[0]!;
  expect(await getAddress(id, theirs.id, sql)).toBeNull();
  expect(await updateAddress(id, theirs.id, addr("X"), sql)).toBe(false);
  expect(await deleteAddress(id, theirs.id, sql)).toBe(false);
  expect(await setDefaultAddress(id, theirs.id, sql)).toBe(false);
  for (const bad of ["abc", "1; drop table addresses", "", "9".repeat(19)]) {
    expect(await updateAddress(id, bad, addr("X"), sql)).toBe(false);
    expect(await setDefaultAddress(id, bad, sql)).toBe(false);
    expect(await deleteAddress(id, bad, sql)).toBe(false);
  }
  expect((await listAddresses(other, sql))[0]?.recipient).toBe("C");

  // Deleting the default hands it to the remaining one.
  await deleteAddress(id, list[0]!.id, sql);
  expect((await listAddresses(id, sql)).map((a) => [a.recipient, a.isDefault])).toEqual([["A", true]]);
});

it("limits saved addresses", async () => {
  const id = await make();
  const results = await Promise.all(Array.from({ length: ADDRESS_MAX + 3 }, (_, i) => addAddress(id, addr(`A${i}`), sql)));
  expect(results.filter(Boolean)).toHaveLength(ADDRESS_MAX);
  expect(await listAddresses(id, sql)).toHaveLength(ADDRESS_MAX);
});

it("refuses a bad PIN at the database too", async () => {
  const id = await make();
  await expect(addAddress(id, { ...addr(), pin: "12345" }, sql)).rejects.toThrow();
});
