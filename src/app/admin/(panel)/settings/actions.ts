"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/account/state";
import { requireOwner } from "@/server/admin/guard";
import { parseSettingsForm, readSettingsValues, writeSettings } from "@/server/admin/settings-write";
import { RESTORE_LIMIT, RESTORE_PHRASE, RESTORE_WINDOW_S, restoreOriginalStore } from "@/server/admin/restore";
import { rateLimit } from "@/server/auth/rate-limit";
import { getSql } from "@/server/db";

function refreshStore() {
  revalidatePath("/", "layout"); // every store page reads these values
}

export async function saveSettings(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const sql = getSql();
  const { values, fieldErrors } = parseSettingsForm(form, await readSettingsValues(sql));
  if (!values) return { error: "Please check the highlighted fields.", fieldErrors };
  await writeSettings(sql, values);
  refreshStore();
  return { done: "Saved. The store shows the new values now." };
}

export async function restoreStore(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await requireOwner();
  if (String(form.get("confirm") ?? "").trim() !== RESTORE_PHRASE) return { error: `Type ${RESTORE_PHRASE} in capital letters to confirm.` };
  const sql = getSql();
  const limit = await rateLimit(`admin-restore:${owner.id}`, RESTORE_LIMIT, RESTORE_WINDOW_S, sql);
  if (!limit.ok) return { error: "Restore was used too often. Please wait and try again." };
  await restoreOriginalStore(sql);
  refreshStore();
  return { done: "The store is back to how it started. Admin accounts were kept." };
}
