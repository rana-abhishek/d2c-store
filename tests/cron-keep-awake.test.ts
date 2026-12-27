import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { GET } from "../src/app/api/cron/keep-awake/route";
import { startTestDb, type TestDb } from "./db";

let db: TestDb;
const SECRET = "test-cron-secret-value";
const call = (auth?: string) =>
  GET(new Request("http://localhost/api/cron/keep-awake", { headers: auth ? { authorization: auth } : {} }));

beforeAll(async () => {
  db = await startTestDb();
  process.env.DATABASE_URL = db.url;
});
beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
});
afterAll(async () => {
  await globalThis.__sql?.end();
  globalThis.__sql = undefined;
  delete process.env.CRON_SECRET;
  await db?.stop();
});

it("returns 401 with no header", async () => {
  const res = await call();
  expect(res.status).toBe(401);
  expect(await res.text()).toBe("");
});

it("returns 401 with a wrong secret", async () => {
  expect((await call("Bearer wrong")).status).toBe(401);
  expect((await call(`Bearer ${SECRET}x`)).status).toBe(401);
  expect((await call(SECRET)).status).toBe(401);
});

it("returns 401 when CRON_SECRET is unset, even for 'Bearer undefined' or 'Bearer '", async () => {
  delete process.env.CRON_SECRET;
  expect((await call("Bearer undefined")).status).toBe(401);
  expect((await call("Bearer ")).status).toBe(401);
});

it("returns 200 with the right secret against real Postgres", async () => {
  const res = await call(`Bearer ${SECRET}`);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.json()).toEqual({ ok: true });
});
