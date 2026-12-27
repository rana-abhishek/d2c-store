import "server-only";
import { redirect } from "next/navigation";
import { normalizeOrderNumber } from "@/lib/orders";
import { getShopper } from "../auth/session";
import { getOrderByNumber, getShopperOrder, type OrderDetail } from "./read";
import { hasVisitorAccess } from "./visitor";

export type OrderAccess = { order: OrderDetail; by: { shopperId: string } | "visitor" };

/**
 * The order for this request, or null when it does not exist or this request may not see it (both look the same).
 * Allowed: the logged-in owner, or a browser that passed find-an-order for this order in the last 30 minutes.
 * Sends people with no right and no login to find-an-order.
 */
export async function orderForRequest(raw: string): Promise<OrderAccess | null> {
  const number = normalizeOrderNumber(raw);
  if (!number) return null;
  const shopper = await getShopper();
  if (shopper) {
    const order = await getShopperOrder(shopper.id, number);
    if (order) return { order, by: { shopperId: shopper.id } };
  }
  if (await hasVisitorAccess(number)) {
    const order = await getOrderByNumber(number);
    if (order) return { order, by: "visitor" };
  }
  if (!shopper) redirect("/find-order");
  return null;
}
