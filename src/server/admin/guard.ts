import "server-only";
import { notFound, redirect } from "next/navigation";
import { getAdmin, type Admin } from "./session";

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
