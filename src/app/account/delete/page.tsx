import type { Metadata } from "next";
import { DeleteAccountForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { requireShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Delete account | Kairi Lane", robots: { index: false, follow: false } };

export default async function DeleteAccountPage() {
  await requireShopper("/account/delete");
  return (
    <NarrowPage title="Delete your account" lead="This removes your details, saved addresses and cart for good. It cannot be undone. Enter your password to confirm.">
      <DeleteAccountForm />
    </NarrowPage>
  );
}
