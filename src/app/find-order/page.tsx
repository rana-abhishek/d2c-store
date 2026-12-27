import type { Metadata } from "next";
import { NarrowPage } from "@/components/account/narrow-page";
import { FindOrderForm } from "@/components/orders/find-form";

export const metadata: Metadata = { title: "Track an order | Kairi Lane", robots: { index: false, follow: false } };

export default function FindOrderPage() {
  return (
    <NarrowPage title="Track an order" lead="Enter the order number from your confirmation page and the phone number you used.">
      <FindOrderForm />
    </NarrowPage>
  );
}
