import type { Metadata } from "next";
import Link from "next/link";
import { textLinkClass } from "@/components/info/links";
import { ProsePage } from "@/components/info/prose-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Where to look for help with an order.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <ProsePage
      title="Contact"
      lead="Questions about an order or a product? Start here."
      current="/contact"
      sections={[
        {
          heading: "About an order",
          body: (
            <p>
              Track an order shows where it is and when it should arrive.{" "}
              <Link href="/track" prefetch={false} className={`${textLinkClass} inline-flex min-h-11 items-center`}>
                Track an order
              </Link>
            </p>
          ),
        },
        {
          heading: "This is a demo",
          body: <p>Kairi Lane is a made-up brand. There is no support inbox and no contact form, and nobody will reply.</p>,
        },
      ]}
    />
  );
}
