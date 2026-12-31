"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/account/state";
import { refuseViewer, requireAdmin } from "@/server/admin/guard";
import { changeOrderStatus } from "@/server/admin/orders";

export async function moveOrder(_prev: FormState, form: FormData): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  const number = String(form.get("number") ?? "");
  const r = await changeOrderStatus(number, form.get("from"), form.get("to"));
  revalidatePath(`/admin/orders/${number}`);
  revalidatePath("/admin/orders");
  return r.ok ? { done: "Order updated." } : { error: r.message };
}
