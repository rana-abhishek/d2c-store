import type { PaymentMethod } from "@/server/payment";

/** Every event the store sends, with the only properties each may carry. No names, emails, phones, addresses, order numbers, payment details or totals. */
export type AnalyticsEvents = {
  product_viewed: { category: string; product: string };
  added_to_cart: { product: string; size: string; quantity: number };
  gift_box_added: { jars: number };
  /** Only whether the code worked, never the code. */
  discount_applied: { valid: boolean };
  checkout_started: { items: number };
  payment_succeeded: { method: PaymentMethod };
  payment_declined: { method: PaymentMethod };
  order_cancelled: Record<string, never>;
};

export type AnalyticsEvent = keyof AnalyticsEvents;
