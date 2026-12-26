import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddressForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { getAddress } from "@/server/auth/addresses";
import { requireShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Edit address | Kairi Lane", robots: { index: false, follow: false } };

export default async function EditAddressPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shopper = await requireShopper(`/account/addresses/${encodeURIComponent(id)}`);
  const address = await getAddress(shopper.id, id);
  if (!address) notFound();
  return (
    <NarrowPage title="Edit address" lead="Change anything, then save.">
      <AddressForm address={address} />
    </NarrowPage>
  );
}
