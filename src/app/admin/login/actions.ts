"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/account/state";
import { authenticateAdmin } from "@/server/admin/login";
import { startAdminSession } from "@/server/admin/session";
import { clientIp } from "@/server/auth/client-ip";

export async function adminLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const result = await authenticateAdmin(form.get("email"), form.get("password"), await clientIp());
  if (!result.ok) return { error: result.error, values: { email: result.email } };
  await startAdminSession(result.adminId);
  redirect("/admin");
}
