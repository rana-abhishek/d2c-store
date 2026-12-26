import "server-only";
import type { Sql } from "postgres";
import { getSql } from "../db";

export type RateLimitResult = { ok: boolean; count: number; retryAfterSeconds: number };

/**
 * Fixed-window counter on the `rate_limits` table. One atomic statement counts the attempt, so two requests at the
 * same moment cannot both slip under the limit. `ok` is false once more than `limit` attempts fall in the window.
 * Keys must not hold personal data in plain text (hash an email first).
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number, sql: Sql = getSql()): Promise<RateLimitResult> {
  const [row] = await sql`
    insert into rate_limits (key, window_start, count)
    values (${key}, to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds}), 1)
    on conflict (key, window_start) do update set count = rate_limits.count + 1
    returning count, extract(epoch from (window_start + make_interval(secs => ${windowSeconds}) - now())) as left_s`;
  // Now and then drop windows that are long over, so the table stays small.
  if (Math.random() < 0.02) void sql`delete from rate_limits where window_start < now() - interval '1 day'`.catch(() => {});
  const count = Number(row?.count);
  return { ok: count <= limit, count, retryAfterSeconds: Math.max(1, Math.ceil(Number(row?.left_s))) };
}
