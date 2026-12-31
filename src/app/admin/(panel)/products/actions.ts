"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { refuseViewer, requireAdmin } from "@/server/admin/guard";
import { deleteProduct, parseProductForm, saveProduct, setProductStatus } from "@/server/admin/products";
import { deletePhoto, uploadPhoto } from "@/server/admin/upload";

/** Store pages read the catalog on request, so one call after each write puts the change live with no deploy. */
const goLive = () => revalidatePath("/", "layout");

export async function saveProductAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  const parsed = parseProductForm(form);
  const keep = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  if (!parsed.ok) return { error: "Fix the marked fields and save again.", fieldErrors: parsed.errors, values: keep };
  let photoUrl: string | null | undefined; // undefined keeps the current photo, null removes it
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const up = await uploadPhoto(photo);
    if (!up.ok) return { error: up.error, fieldErrors: { photo: up.error }, values: keep };
    photoUrl = up.url;
  } else if (form.get("removePhoto") === "1") photoUrl = null;
  const saved = await saveProduct(parsed.value, { id: id ?? undefined, photoUrl });
  if (!saved.ok) {
    if (typeof photoUrl === "string") await deletePhoto(photoUrl); // nothing points at the new file, so do not leave it behind
    return { error: saved.errors.form ?? "Fix the marked fields and save again.", fieldErrors: saved.errors, values: keep };
  }
  goLive();
  revalidatePath("/admin/products");
  if (!id) redirect(`/admin/products/${saved.id}?created=1`);
  return { done: "Saved." };
}

export async function productStatusAction(id: string, to: "draft" | "published" | "hidden"): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  if (to !== "draft" && to !== "published" && to !== "hidden") return { error: "That status is not allowed." };
  const r = await setProductStatus(id, to);
  if (!r.ok) return { error: r.error };
  goLive();
  revalidatePath("/admin/products");
  return { done: to === "published" ? "Published. It is on the store now." : to === "hidden" ? "Hidden. It is off the store." : "Moved to drafts." };
}

export async function deleteProductAction(id: string): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  const r = await deleteProduct(id);
  if (!r.ok) return { error: r.error };
  goLive();
  revalidatePath("/admin/products");
  redirect(`/admin/products?${r.result === "archived" ? "archived" : "deleted"}=1`);
}
