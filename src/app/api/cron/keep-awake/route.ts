import { timingSafeEqual } from "node:crypto";
import { getSql } from "@/server/db";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Daily Vercel Cron request that keeps the free Supabase database from pausing. */
export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return new Response(null, { status: 401, headers: HEADERS });
  }
  try {
    await getSql()`select 1`;
  } catch {
    return Response.json({ ok: false, error: "Database unavailable" }, { status: 500, headers: HEADERS });
  }
  return Response.json({ ok: true }, { headers: HEADERS });
}
