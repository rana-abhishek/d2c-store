"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createCode, parseCodeForm, setCodeActive, updateCode } from "@/server/admin/codes";
import { refuseViewer, requireAdmin } from "@/server/admin/guard";
import type { FormState } from "@/components/account/state";

const values = (f: FormData) => Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

export async function saveCode(_prev: FormState, form: FormData): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  const editing = typeof form.get("editing") === "string" && form.get("editing") !== "" ? String(form.get("editing")).toUpperCase() : undefined;
  const parsed = parseCodeForm(form, editing);
  if (!parsed.ok) return { fieldErrors: parsed.errors, values: values(form) };
  const r = editing ? await updateCode(parsed.value) : await createCode(parsed.value);
  if (!r.ok) return { fieldErrors: r.errors, values: values(form) };
  revalidatePath("/admin/codes");
  redirect("/admin/codes");
}

export async function toggleCode(_prev: FormState, form: FormData): Promise<FormState> {
  const refused = refuseViewer(await requireAdmin());
  if (refused) return refused;
  await setCodeActive(String(form.get("code") ?? ""), form.get("active") === "true");
  revalidatePath("/admin/codes");
  return {};
}
