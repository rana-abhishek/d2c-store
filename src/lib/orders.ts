export type OrderStatus = "pending_payment" | "placed" | "packed" | "shipped" | "delivered" | "cancelled" | "payment_failed";

/** "kl-42" is not an order number; "KL-001042", "kl001042" and "001042" all become "KL-001042". Null when it cannot be one. */
export function normalizeOrderNumber(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const m = /^(?:(?:KL-?)?(\d{6})|SM-?(\d{4}))$/.exec(input.trim().toUpperCase().replace(/\s+/g, ""));
  if (!m) return null;
  return m[1] ? `KL-${m[1]}` : `SM-${m[2]}`; // SM- numbers belong to the seeded sample orders
}

/** The last 10 digits of a phone number ("+91 90000 00001" and "09000000001" both give "9000000001"), or null under 10 digits. */
export function lastTenDigits(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Waiting for payment",
  placed: "Placed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  payment_failed: "Payment failed",
};

export const PACKED_MESSAGE = "This order has been packed, so it can no longer be cancelled.";
export const NOT_FOUND_MESSAGE = "We could not find that order. Please check the order number and phone number.";

const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const dayTimeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

/** "26 December" */
export const formatDay = (d: Date) => dayFormat.format(d);
/** "26 December, 11:40 am" */
export const formatDayTime = (d: Date) => dayTimeFormat.format(d).replace(" at ", ", ");
