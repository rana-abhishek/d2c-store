import "server-only";
import { notFound, redirect } from "next/navigation";
import { getAdmin, type Admin } from "./session";

export const VIEW_ONLY = "View only: changes are turned off in this demo.";

/** For admin pages and server actions. Not logged in (or deactivated) goes to the login page. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** Owner-only pages and actions. A logged-in admin gets "not found", so the page does not even confirm it exists. */
export async function requireOwner(): Promise<Admin> {
  const admin = await requireAdmin();
  if (admin.role !== "owner") notFound();
  return admin;
}

/** Every server action that writes calls this after `requireAdmin()` and returns the refusal, if any. */
export function refuseViewer(admin: Admin): { error: string } | null {
  return admin.role === "viewer" ? { error: VIEW_ONLY } : null;
}
