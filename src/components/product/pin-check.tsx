import { cookies } from "next/headers";
import { estimateDelivery, PIN_COOKIE } from "@/lib/delivery";
import { getPinZones } from "@/server/settings";
import type { PinState } from "./pin-action";
import { PinForm } from "./pin-form";

/**
 * Delivery date for the shopper's saved PIN code, with a form to check or change it.
 * Reads the cookie. Do not wrap it in <Suspense>: streamed content is hidden until JavaScript swaps it in, so the form would vanish without JS.
 */
export async function PinCheck({ variant = "product" }: { variant?: "product" | "band" }) {
  const saved = (await cookies()).get(PIN_COOKIE)?.value ?? "";
  let initial: PinState = null;
  if (saved) {
    const result = estimateDelivery(saved, await getPinZones(), new Date());
    if (result.ok) initial = { pin: saved, result };
  }
  return <PinForm initial={initial} variant={variant} />;
}
