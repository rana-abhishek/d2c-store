import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** The caller's IP as the host reports it (first `x-forwarded-for` entry), or "unknown". */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) || h.get("x-real-ip")?.slice(0, 64) || "unknown";
}

/** Rate-limit keys use a hash so the table never holds an email in plain text. */
export const keyHash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);
