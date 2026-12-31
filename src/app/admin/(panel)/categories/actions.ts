"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { refuseViewer, requireAdmin } from "@/server/admin/guard";
import { moveCategory, parseCategoryForm, saveCategory, setCategoryStatus, type CategoryStatus } from "@/server/admin/categories";

const goLive = () => {
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
};

export async function saveCategoryAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  const parsed = parseCategoryForm(form);
  const values = { name: String(form.get("name") ?? ""), hindiName: String(form.get("hindiName") ?? "") };
  if (!parsed.ok) return { error: "Fix the marked fields and save again.", fieldErrors: parsed.errors, values };
  const r = await saveCategory(parsed.value, id ?? undefined);
  if (!r.ok) return { error: r.errors.form ?? "Could not save.", values };
  goLive();
  if (!id) redirect("/admin/categories?added=1");
  return { done: "Saved." };
}

export async function categoryStatusAction(id: string, to: CategoryStatus): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  if (to !== "visible" && to !== "hidden" && to !== "archived") return { error: "That status is not allowed." };
  const r = await setCategoryStatus(id, to);
  if (!r.ok) return { error: "That category no longer exists." };
  goLive();
  return { done: to === "visible" ? "Turned on." : to === "hidden" ? `Turned off. ${r.affected} ${r.affected === 1 ? "product is" : "products are"} off the store.` : "Archived." };
}

export async function moveCategoryAction(id: string, dir: "up" | "down"): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  if (dir !== "up" && dir !== "down") return { error: "That direction is not allowed." };
  await moveCategory(id, dir);
  goLive();
  return {};
}
