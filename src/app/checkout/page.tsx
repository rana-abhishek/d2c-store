import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { CartCountSync } from "@/components/cart/count-sync";
import { SampleNote } from "@/components/account/sample-shopper";
import { CheckoutForm, type AddressChoice } from "@/components/checkout/checkout-form";
import { SummaryList, type SummaryRow } from "@/components/checkout/summary";
import { estimateDelivery } from "@/lib/delivery";
import { formatPaise } from "@/lib/money";
import { listAddresses } from "@/server/auth/addresses";
import { requireShopper } from "@/server/auth/session";
import { getCart } from "@/server/cart";
import { getPinZones } from "@/server/settings";

export const metadata: Metadata = { title: "Checkout | Kairi Lane", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const shopper = await requireShopper("/checkout");
  const [cart, addresses, zones] = await Promise.all([getCart(shopper.id), listAddresses(shopper.id), getPinZones()]);
  const counted = cart.items.filter((i) => i.available);
  const boxes = cart.boxes.filter((b) => b.available);
  if (counted.length === 0 && boxes.length === 0) redirect("/cart");

  const now = new Date();
  const choices: AddressChoice[] = addresses.map((a) => {
    const est = estimateDelivery(a.pin, zones, now);
    return {
      id: a.id,
      lines: [a.recipient, [a.line1, a.line2].filter(Boolean).join(", "), `${a.city}, ${a.state} ${a.pin}`, a.phone],
      arrives: est.ok ? est.label : null,
      problem: est.ok ? null : est.error,
    };
  });
  const rows: SummaryRow[] = [
    ...counted.map((i) => ({ key: i.lineId, label: `${i.productName}, ${i.sizeLabel}${i.qty > 1 ? ` × ${i.qty}` : ""}`, amount: formatPaise(i.linePaise) })),
    ...boxes.map((b) => ({ key: b.lineId, label: b.label, amount: formatPaise(b.linePaise) })),
    ...(cart.codeApplied ? [{ key: "code", label: `Code ${cart.code}`, amount: `−${formatPaise(cart.discountPaise)}` }] : []),
  ];
  const skipped = cart.items.length + cart.boxes.length - counted.length - boxes.length;

  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <CartCountSync count={cart.count} />
      <TrackOnMount event="checkout_started" props={{ items: counted.length + boxes.length }} />
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Checkout</h1>
      {skipped > 0 ? (
        <p role="status" className="mt-4">
          Some items in your cart cannot be bought now and are not counted.{" "}
          <Link href="/cart" className="underline underline-offset-4">
            Review your cart
          </Link>
        </p>
      ) : null}
      {cart.code && !cart.codeApplied ? (
        <p role="status" className="mt-4 font-medium text-[#7D1710]">
          {cart.code} is not being used: {cart.codeProblem}{" "}
          <Link href="/cart" className="underline underline-offset-4">
            Remove it in your cart
          </Link>{" "}
          to continue.
        </p>
      ) : null}
      {shopper.seedRole === "sample_shopper" ? <SampleNote /> : null}
      <CheckoutForm
        token={randomUUID()}
        addresses={choices}
        defaultAddressId={addresses[0]?.id ?? "new"}
        totalPaise={cart.totalPaise}
        summary={<SummaryList rows={rows} deliveryPaise={cart.deliveryPaise} totalPaise={cart.totalPaise} />}
      />
      <Link href="/cart" className="mt-6 inline-flex min-h-11 items-center underline underline-offset-4">
        Back to your cart
      </Link>
    </div>
  );
}
