"use server";
import { cookies } from "next/headers";
import { estimateDelivery, PIN_COOKIE, type DeliveryEstimate } from "@/lib/delivery";
import { getPinZones } from "@/server/settings";

const NINETY_DAYS_S = 60 * 60 * 24 * 90;

export type PinState = { pin: string; result: DeliveryEstimate } | null;

/** Form action. Works without JavaScript: the page re-renders with the returned state. */
export async function checkPin(_prev: PinState, formData: FormData): Promise<PinState> {
  const pin = String(formData.get("pin") ?? "").replace(/\s+/g, "");
  const result = estimateDelivery(pin, await getPinZones(), new Date());
  if (result.ok) {
    (await cookies()).set(PIN_COOKIE, pin, { maxAge: NINETY_DAYS_S, path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  }
  return { pin, result };
}
