import { cookies } from "next/headers";
import { estimateDelivery, PIN_COOKIE } from "@/lib/delivery";
import { getPinZones } from "@/server/settings";
import type { PinState } from "./pin-action";
import { PinForm } from "./pin-form";

/**
 * Delivery date for the shopper's saved PIN code, with a form to check or change it.
 * Reads the cookie, so render it inside <Suspense> to keep the rest of the page out of the dynamic part.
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

/** Same footprint while the cookie is read. */
export function PinCheckFallback({ variant = "product" }: { variant?: "product" | "band" }) {
  return <div aria-hidden="true" className={variant === "band" ? "min-h-[4.5rem] w-full max-w-[28.75rem]" : "mt-6 min-h-[8.5rem] rounded-lg bg-blush"} />;
}
