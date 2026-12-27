"use server";

import { redirect } from "next/navigation";
import { normalizeOrderNumber } from "@/lib/orders";
import { orderForRequest } from "@/server/orders/access";
import { cancelOrder } from "@/server/orders/cancel";

/** Re-checks who is asking on every call; the form field only names the order. */
export async function cancelOrderAction(form: FormData): Promise<void> {
  const number = normalizeOrderNumber(form.get("orderNumber"));
  if (!number) redirect("/find-order");
  const access = await orderForRequest(number);
  if (!access) redirect("/find-order");
  const result = await cancelOrder(number, access.by);
  const c = result.ok ? "cancelled" : result.reason === "packed" ? "packed" : result.reason === "already_cancelled" ? "gone" : "";
  redirect(`/orders/${number}${c ? `?c=${c}` : ""}`);
}
