import type { Metadata } from "next";
import { ProsePage } from "@/components/info/prose-page";

export const metadata: Metadata = { title: "Delivery", description: "What delivery costs and how long it takes.", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <ProsePage
      title="Delivery"
      lead="We deliver to most PIN codes in India."
      current="/delivery"
      sections={[
        { heading: "What it costs", body: <p>₹79 for each order, and free when your order is ₹999 or more.</p> },
        { heading: "How long it takes", body: <p>Orders arrive in 2 to 7 days, depending on your PIN code. Enter your PIN code on any product page to see your date before you order.</p> },
        { heading: "Following your order", body: <p>Open Track an order at any time. Your order moves from placed to packed, on the way, and delivered.</p> },
      ]}
    />
  );
}
