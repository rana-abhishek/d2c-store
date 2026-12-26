import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { requireShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Change password | Kairi Lane", robots: { index: false, follow: false } };

export default async function PasswordPage() {
  await requireShopper("/account/password");
  return (
    <NarrowPage title="Change password" lead="You will stay logged in here. Other devices are logged out.">
      <ChangePasswordForm />
    </NarrowPage>
  );
}
