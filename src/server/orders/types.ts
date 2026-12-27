import type { AddressInput } from "@/server/auth/validate";
import type { PaymentMethod } from "@/server/payment";

export type OrderStatus = "pending_payment" | "placed" | "packed" | "shipped" | "delivered" | "cancelled" | "payment_failed";

/** What checkout hands to the order code. Prices, totals and stock are never part of it: they come from the database. */
export type OrderRequest = {
  shopperId: string;
  email: string;
  ship: AddressInput;
  method: PaymentMethod;
  /** A fresh uuid from the checkout form. The same token always gives back the same order. */
  checkoutToken: string;
};

export type PlaceResult =
  | { ok: true; orderNumber: string; duplicate: boolean }
  | { ok: false; reason: "empty" | "stock" | "code" | "token"; message: string };

export type DeclineResult =
  | { ok: true; orderNumber: string }
  | { ok: false; reason: "empty" | "token"; message: string };

export type PlacedItem = {
  productName: string;
  sizeLabel: string;
  unitPaise: number;
  qty: number;
  giftGroup: number | null;
  giftBoxLabel: string | null;
  giftBoxPaise: number | null;
  giftBoxNote: string | null;
};

export type PlacedOrder = {
  orderNumber: string;
  status: OrderStatus;
  recipient: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pin: string;
  subtotalPaise: number;
  discountPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  discountCode: string | null;
  paymentMethod: PaymentMethod;
  placedAt: Date;
  items: PlacedItem[];
};
