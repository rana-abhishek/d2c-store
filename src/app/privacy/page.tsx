import type { Metadata } from "next";
import { ProsePage } from "@/components/info/prose-page";


export const metadata: Metadata = { title: "Privacy", description: "What this demo store keeps and what it never saves.", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <ProsePage
      title="Privacy"
      lead="This is a demo store. Here is exactly what it keeps."
      current="/privacy"
      sections={[
        { heading: "What we save", body: <p>Your name, email, saved addresses, cart and orders, in our database. Your password is stored scrambled, so nobody can read it.</p> },
        { heading: "What we never save", body: <p>Card numbers, UPI IDs or any other payment details. Payment here is simulated.</p> },
        { heading: "Visits", body: <p>We count page views and button taps to improve the store. We never attach your name, email, phone or address to them.</p> },
        { heading: "Deleting your data", body: <p>Choose Delete account on your account page. Your details are removed straight away.</p> },
      ]}
    />
  );
}
