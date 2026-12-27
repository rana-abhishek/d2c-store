import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hashToken } from "../auth/session";

export const VISITOR_COOKIE = "kl_order";
export const VISITOR_MINUTES = 30;

const sign = (orderNumber: string, expires: number) => hashToken(`order-view:${orderNumber}:${expires}`);

/** "KL-001042.<expiry ms>.<signature>": proves the holder passed find-an-order for that one order. */
export function makeVisitorToken(orderNumber: string, now = Date.now()): string {
  const expires = now + VISITOR_MINUTES * 60_000;
  return `${orderNumber}.${expires}.${sign(orderNumber, expires)}`;
}

/** The order number the token allows, or null when it is forged, malformed or past its time. */
export function readVisitorToken(token: string | undefined, now = Date.now()): string | null {
  const [orderNumber, exp, sig, extra] = (token ?? "").split(".");
  if (!orderNumber || !exp || !sig || extra !== undefined || !/^\d{1,15}$/.test(exp) || Number(exp) <= now) return null;
  const want = Buffer.from(sign(orderNumber, Number(exp)));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? orderNumber : null;
}

export async function grantVisitorAccess(orderNumber: string): Promise<void> {
  (await cookies()).set(VISITOR_COOKIE, makeVisitorToken(orderNumber), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: VISITOR_MINUTES * 60,
  });
}

/** True when this browser passed find-an-order for exactly this order in the last 30 minutes. */
export async function hasVisitorAccess(orderNumber: string): Promise<boolean> {
  return readVisitorToken((await cookies()).get(VISITOR_COOKIE)?.value) === orderNumber;
}
