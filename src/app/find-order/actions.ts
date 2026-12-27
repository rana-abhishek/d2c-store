"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { NOT_FOUND_MESSAGE, normalizeOrderNumber } from "@/lib/orders";
import { clientIp, keyHash } from "@/server/auth/client-ip";
import { rateLimit } from "@/server/auth/rate-limit";
import { findOrder } from "@/server/orders/read";
import { grantVisitorAccess } from "@/server/orders/visitor";

const FIND_LIMIT = 5;
const FIND_WINDOW_SECONDS = 15 * 60;

export async function findOrderAction(_prev: FormState, form: FormData): Promise<FormState> {
  const orderNumber = String(form.get("orderNumber") ?? "").slice(0, 40);
  const phone = String(form.get("phone") ?? "").slice(0, 40);
  const values = { orderNumber, phone };

  // Every try counts, right or wrong, per IP and per order number, so one order cannot be guessed from many addresses.
  const normalized = normalizeOrderNumber(orderNumber);
  const limits = [await rateLimit(`find-order:ip:${keyHash(await clientIp())}`, FIND_LIMIT, FIND_WINDOW_SECONDS)];
  if (normalized) limits.push(await rateLimit(`find-order:no:${normalized}`, FIND_LIMIT, FIND_WINDOW_SECONDS));
  const blocked = limits.find((l) => !l.ok);
  if (blocked) {
    const minutes = Math.ceil(blocked.retryAfterSeconds / 60);
    return { error: `Too many tries. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`, values };
  }

  const found = await findOrder(orderNumber, phone);
  if (!found) return { error: NOT_FOUND_MESSAGE, values };
  await grantVisitorAccess(found);
  redirect(`/orders/${found}`);
}
