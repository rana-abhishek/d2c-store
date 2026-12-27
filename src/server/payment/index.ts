/**
 * The one payment module. Payment is simulated: nothing here talks to a provider and nothing is stored.
 * A real provider replaces `simulatePayment` (same inputs, same three outcomes) without touching checkout.
 * Card numbers, expiry, CVV and UPI IDs are read here and never stored, logged or returned.
 */
import { randomInt } from "node:crypto";

export const PAYMENT_METHODS = ["upi", "card", "netbanking", "cod"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const isPaymentMethod = (v: unknown): v is PaymentMethod => typeof v === "string" && (PAYMENT_METHODS as readonly string[]).includes(v);

export const METHOD_LABELS: Record<PaymentMethod, string> = { upi: "UPI", card: "Card", netbanking: "Netbanking", cod: "Cash on delivery" };

export type PaymentField = "upiId" | "cardNumber" | "expiry" | "cvv" | "bank";
export type PaymentInput = Partial<Record<PaymentField, string>>;

export type PaymentResult =
  | { status: "success"; ref: string }
  | { status: "declined"; message: string }
  | { status: "invalid"; errors: Partial<Record<PaymentField, string>> };

/** How long the simulated payment "takes", so the pending screen is real. */
export const PAYMENT_DELAY_MS = 1500;

export const TEST_UPI = { success: "success@demo", fail: "fail@demo" } as const;
export const TEST_CARD = { success: "4000 0000 0000 0001", fail: "4000 0000 0000 0002" } as const;
export const TEST_BANKS = [
  { value: "demo-ok", label: "Demo Bank (succeeds)" },
  { value: "demo-fail", label: "Demo Bank (declines)" },
] as const;

const DECLINED = "You have not been charged and your cart is safe. Try again or choose another way to pay.";
const REF_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const REF_TAG: Record<PaymentMethod, string> = { upi: "UPI", card: "CARD", netbanking: "NB", cod: "COD" };

/** A fake reference such as SIM-CARD-7Q3K. Not derived from anything the shopper typed. */
export function simulatedRef(method: PaymentMethod): string {
  let tail = "";
  for (let i = 0; i < 4; i++) tail += REF_CHARS[randomInt(REF_CHARS.length)];
  return `SIM-${REF_TAG[method]}-${tail}`;
}

const digits = (s: string) => s.replace(/[\s-]/g, "");

/** Pure apart from the random reference. Only the fields of the chosen method are looked at. */
export function simulatePayment(method: PaymentMethod, input: PaymentInput, now: Date = new Date()): PaymentResult {
  const errors: Partial<Record<PaymentField, string>> = {};
  let decline = false;

  if (method === "upi") {
    const id = (input.upiId ?? "").trim().toLowerCase();
    if (id === TEST_UPI.fail) decline = true;
    else if (id !== TEST_UPI.success) errors.upiId = `Use a test value: ${TEST_UPI.success} or ${TEST_UPI.fail}.`;
  } else if (method === "card") {
    const number = digits(input.cardNumber ?? "");
    if (number === digits(TEST_CARD.fail)) decline = true;
    else if (number !== digits(TEST_CARD.success)) errors.cardNumber = "Use one of the test card numbers shown above.";
    const m = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec((input.expiry ?? "").trim());
    if (!m) errors.expiry = "Enter a future expiry as MM / YY.";
    else {
      const year = 2000 + Number(m[2]);
      const month = Number(m[1]);
      if (year < now.getUTCFullYear() || (year === now.getUTCFullYear() && month < now.getUTCMonth() + 1)) errors.expiry = "Enter a future expiry as MM / YY.";
    }
    if (!/^\d{3}$/.test((input.cvv ?? "").trim())) errors.cvv = "Enter any 3 digits.";
  } else if (method === "netbanking") {
    const bank = (input.bank ?? "").trim();
    if (bank === "demo-fail") decline = true;
    else if (bank !== "demo-ok") errors.bank = "Choose one of the demo banks.";
  }

  if (Object.keys(errors).length > 0) return { status: "invalid", errors };
  if (decline) return { status: "declined", message: DECLINED };
  return { status: "success", ref: simulatedRef(method) };
}
