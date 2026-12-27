"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/account/state";
import { requireOwner } from "@/server/admin/guard";
import { addMember, changeRole, removeMember, resetPassword } from "@/server/admin/team";
import { getSql } from "@/server/db";

export async function addTeamMember(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const r = await addMember(getSql(), { email: form.get("email"), name: form.get("name"), role: form.get("role"), password: form.get("password") });
  if (!r.ok) return { error: r.error, fieldErrors: r.fieldErrors, values: { email: String(form.get("email") ?? ""), name: String(form.get("name") ?? ""), role: String(form.get("role") ?? "") } };
  revalidatePath("/admin/team");
  return { done: "Added. Give them the starting password yourself; nothing is emailed." };
}

export async function resetTeamPassword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const r = await resetPassword(getSql(), String(form.get("id") ?? ""), form.get("password"));
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/team");
  return { done: "Password changed. They were logged out everywhere." };
}

export async function removeTeamMember(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const r = await removeMember(getSql(), String(form.get("id") ?? ""));
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/team");
  return { done: "Removed. They can no longer log in." };
}

export async function changeTeamRole(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const r = await changeRole(getSql(), String(form.get("id") ?? ""), form.get("role"));
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/team");
  return { done: "Role changed." };
}
