import type { Metadata } from "next";
import { AddressForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { requireShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Add an address | Kairi Lane", robots: { index: false, follow: false } };

export default async function NewAddressPage() {
  await requireShopper("/account/addresses/new");
  return (
    <NarrowPage title="Add an address" lead="Where should we deliver?">
      <AddressForm />
    </NarrowPage>
  );
}
