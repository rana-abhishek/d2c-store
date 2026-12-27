import type { PaymentMethod } from "@/server/payment";

/** What the checkout action hands back to the form. Never holds a card number, expiry, CVV or UPI ID. */
export type CheckoutState = {
  /** The token the next submit must carry. A new one after a declined payment. */
  token: string;
  error?: string;
  declined?: boolean;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Partial<Record<string, string>> & { method?: PaymentMethod };
};
