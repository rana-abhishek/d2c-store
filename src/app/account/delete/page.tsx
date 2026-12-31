import type { Metadata } from "next";
import { DeleteAccountForm } from "@/components/account/forms";
import Link from "next/link";
import { outlineButton } from "@/components/account/field";
import { NarrowPage } from "@/components/account/narrow-page";
import { requireShopper } from "@/server/auth/session";
import { getPasswordHash } from "@/server/auth/shoppers";

export const metadata: Metadata = { title: "Delete account | Kairi Lane", robots: { index: false, follow: false } };

export default async function DeleteAccountPage() {
  const shopper = await requireShopper("/account/delete");
  if (shopper.seedRole !== null) {
    return (
      <NarrowPage title="Not available" lead="This is a shared demo account, so this is turned off for it.">
        <Link href="/account" className={outlineButton}>
          Back to account
        </Link>
      </NarrowPage>
    );
  }
  const googleOnly = (await getPasswordHash(shopper.id)) === null;
  return (
    <NarrowPage
      title="Delete your account"
      lead={`This removes your details, saved addresses and cart for good. It cannot be undone. ${googleOnly ? "Type DELETE to confirm." : "Enter your password to confirm."}`}
    >
      <DeleteAccountForm googleOnly={googleOnly} />
    </NarrowPage>
  );
}
