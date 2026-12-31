import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/forms";
import Link from "next/link";
import { outlineButton } from "@/components/account/field";
import { NarrowPage } from "@/components/account/narrow-page";
import { requireShopper } from "@/server/auth/session";
import { getPasswordHash } from "@/server/auth/shoppers";

export const metadata: Metadata = { title: "Change password | Kairi Lane", robots: { index: false, follow: false } };

export default async function PasswordPage() {
  const shopper = await requireShopper("/account/password");
  if (shopper.seedRole !== null) {
    return (
      <NarrowPage title="Not available" lead="This is a shared demo account, so this is turned off for it.">
        <Link href="/account" className={outlineButton}>
          Back to account
        </Link>
      </NarrowPage>
    );
  }
  if ((await getPasswordHash(shopper.id)) === null) {
    return (
      <NarrowPage title="No password to change" lead="You sign in with Google, so this account has no password.">
        <Link href="/account" className={outlineButton}>
          Back to account
        </Link>
      </NarrowPage>
    );
  }
  return (
    <NarrowPage title="Change password" lead="You will stay logged in here. Other devices are logged out.">
      <ChangePasswordForm />
    </NarrowPage>
  );
}
