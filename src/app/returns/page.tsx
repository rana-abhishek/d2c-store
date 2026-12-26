import type { Metadata } from "next";
import { ProsePage } from "@/components/info/prose-page";


export const metadata: Metadata = { title: "Returns", description: "What we replace or refund.", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <ProsePage
      title="Returns"
      lead="If something arrives broken, leaking or wrong, we will put it right."
      current="/returns"
      sections={[
        { heading: "What we replace or refund", body: <p>Damaged, leaking or incorrect items, when you tell us within 7 days of delivery.</p> },
        { heading: "What we can’t take back", body: <p>Opened jars and packs, because they are food.</p> },
        { heading: "Cancelling", body: <p>You can cancel from your account until the order is packed.</p> },
      ]}
    />
  );
}
