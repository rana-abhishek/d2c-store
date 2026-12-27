"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import type { CheckoutState } from "@/components/checkout/state";
import { estimateDelivery } from "@/lib/delivery";
import { addAddress, getAddress } from "@/server/auth/addresses";
import { rateLimit } from "@/server/auth/rate-limit";
import { getShopper } from "@/server/auth/session";
import { type AddressInput, parseAddress } from "@/server/auth/validate";
import { findByToken, placeOrder, recordDeclined, TOKEN_RE } from "@/server/orders/place";
import type { OrderRequest } from "@/server/orders/types";
import { isPaymentMethod, PAYMENT_DELAY_MS, simulatePayment, type PaymentInput } from "@/server/payment";
import { getPinZones } from "@/server/settings";

const text = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.slice(0, 60) : "";
};

export async function checkoutAction(prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const shopper = await getShopper();
  if (!shopper) redirect("/login?next=%2Fcheckout");

  const sent = text(form, "checkoutToken");
  const token = TOKEN_RE.test(sent) ? sent : prev.token;
  const fail = (state: Omit<CheckoutState, "token">, newToken = false): CheckoutState => ({ token: newToken ? randomUUID() : token, ...state });

  // The same form sent twice: the first order wins.
  const earlier = await findByToken(shopper.id, token);
  if (earlier?.status === "placed") redirect(`/checkout/placed/${earlier.orderNumber}`);

  const method = form.get("method");
  const values: CheckoutState["values"] = { addressId: text(form, "addressId"), method: isPaymentMethod(method) ? method : undefined };
  for (const k of ["recipient", "phone", "line1", "line2", "city", "state", "pin", "bank"]) values[k] = String(form.get(k) ?? "").slice(0, 200);
  values.save = form.get("save") === "on" ? "on" : "";
  if (!isPaymentMethod(method)) return fail({ values, fieldErrors: { method: "Choose how you want to pay." } });

  // Address: one of the shopper's own, or a new one checked with the same rules as the account pages.
  let ship: AddressInput;
  const addressId = text(form, "addressId");
  if (addressId && addressId !== "new") {
    const saved = await getAddress(shopper.id, addressId);
    if (!saved) return fail({ values, error: "We could not find that address. Please choose another." });
    ship = saved;
  } else {
    const parsed = parseAddress(form);
    if (Object.keys(parsed.errors).length > 0) return fail({ values, fieldErrors: parsed.errors });
    ship = parsed.values;
  }
  const estimate = estimateDelivery(ship.pin, await getPinZones(), new Date());
  if (!estimate.ok) return fail({ values, error: `We cannot deliver to ${ship.pin}. ${estimate.error}`, fieldErrors: addressId && addressId !== "new" ? undefined : { pin: estimate.error } });

  const input: PaymentInput = {
    upiId: String(form.get("upiId") ?? "").slice(0, 100),
    cardNumber: String(form.get("cardNumber") ?? "").slice(0, 40),
    expiry: String(form.get("expiry") ?? "").slice(0, 20),
    cvv: String(form.get("cvv") ?? "").slice(0, 10),
    bank: String(form.get("bank") ?? "").slice(0, 40),
  };
  const checked = simulatePayment(method, input);
  if (checked.status === "invalid") return fail({ values, fieldErrors: checked.errors });

  const limit = await rateLimit(`checkout:shopper:${shopper.id}`, 30, 15 * 60);
  if (!limit.ok) return fail({ values, error: "Too many tries. Wait a few minutes and try again." });

  // The pending screen: the simulated provider "takes a moment".
  await new Promise((r) => setTimeout(r, PAYMENT_DELAY_MS));

  const req: OrderRequest = { shopperId: shopper.id, email: shopper.email, ship, method, checkoutToken: token };
  if (checked.status === "declined") {
    const r = await recordDeclined(req);
    if (!r.ok && r.reason === "empty") redirect("/cart");
    return fail({ values, declined: true }, true);
  }

  const placed = await placeOrder(req, checked.ref);
  if (!placed.ok) {
    if (placed.reason === "empty") redirect("/cart");
    return fail({ values, error: placed.message }, placed.reason === "token");
  }
  if (!placed.duplicate && form.get("save") === "on" && (!addressId || addressId === "new")) {
    try {
      await addAddress(shopper.id, ship);
    } catch {
      // The order is placed; a failed "save this address" must not undo it.
    }
  }
  redirect(`/checkout/placed/${placed.orderNumber}`);
}
