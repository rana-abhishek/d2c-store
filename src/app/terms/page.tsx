import type { Metadata } from "next";
import { ProsePage } from "@/components/info/prose-page";


export const metadata: Metadata = { title: "Terms", description: "The terms of using this demo store.", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <ProsePage
      title="Terms"
      lead="Kairi Lane is a demonstration, not a real shop."
      current="/terms"
      sections={[
        { heading: "Nothing is for sale", body: <p>Orders are not packed or delivered, and no money is taken.</p> },
        { heading: "Your account", body: <p>Please don’t enter real personal details, or a password you use elsewhere. We may clear accounts and orders at any time.</p> },
        { heading: "Photos and artwork", body: <p>Photos are free to use under CC0. Packs and labels were designed for this demo.</p> },
      ]}
    />
  );
}
