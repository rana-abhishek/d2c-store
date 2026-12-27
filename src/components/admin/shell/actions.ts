"use server";

import { redirect } from "next/navigation";
import { endAdminSession } from "@/server/admin/session";

export async function adminLogout(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}
