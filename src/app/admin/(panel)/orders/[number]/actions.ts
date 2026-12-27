"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/account/state";
import { requireAdmin } from "@/server/admin/guard";
import { changeOrderStatus } from "@/server/admin/orders";

export async function moveOrder(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const number = String(form.get("number") ?? "");
  const r = await changeOrderStatus(number, form.get("from"), form.get("to"));
  revalidatePath(`/admin/orders/${number}`);
  revalidatePath("/admin/orders");
  return r.ok ? { done: "Order updated." } : { error: r.message };
}
