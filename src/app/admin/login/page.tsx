import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoAdminForm } from "@/components/account/demo-admin";
import { getAdmin } from "@/server/admin/session";
import { AdminLoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin log in | Kairi Lane", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="mx-auto w-full max-w-[460px] px-5 pb-24 pt-14 lg:pt-24">
      <p className="pb-7 font-display text-3xl">Kairi Lane</p>
      <h1 className="text-h2 leading-tight">Log in to manage the store</h1>
      <p className="mt-2 text-muted">Only people added by the owner can log in.</p>
      <AdminLoginForm />
      <p className="mt-5">Forgot your password? Ask the owner to reset it.</p>
      <DemoAdminForm />
    </div>
  );
}
