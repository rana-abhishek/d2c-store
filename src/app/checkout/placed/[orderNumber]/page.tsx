import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { CartCountSync } from "@/components/cart/count-sync";
import { outlineButton, primaryButton } from "@/components/account/field";
import { SummaryList, type SummaryRow } from "@/components/checkout/summary";
import { estimateDelivery } from "@/lib/delivery";
import { formatPaise } from "@/lib/money";
import { requireShopper } from "@/server/auth/session";
import { getPlacedOrder } from "@/server/orders/place";
import { getPinZones } from "@/server/settings";

export const metadata: Metadata = { title: "Order placed | Kairi Lane", robots: { index: false, follow: false } };

export default async function PlacedPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const shopper = await requireShopper(`/checkout/placed/${orderNumber}`);
  const order = await getPlacedOrder(shopper.id, orderNumber);
  if (!order) notFound();

  const est = estimateDelivery(order.pin, await getPinZones(), order.placedAt);
  const firstName = shopper.name.split(" ")[0] ?? shopper.name;
  const rows: SummaryRow[] = [];
  order.items.forEach((i, n) => {
    if (i.giftGroup === null) rows.push({ key: `i${n}`, label: `${i.productName}, ${i.sizeLabel}${i.qty > 1 ? ` × ${i.qty}` : ""}`, amount: formatPaise(i.unitPaise * i.qty) });
    else if (i.giftBoxLabel) rows.push({ key: `g${n}`, label: `${i.giftBoxLabel}${i.giftBoxNote ? `, note: ${i.giftBoxNote}` : ""}`, amount: formatPaise(i.giftBoxPaise ?? 0) });
  });
  if (order.discountPaise > 0) rows.push({ key: "code", label: `Code ${order.discountCode ?? ""}`.trim(), amount: `−${formatPaise(order.discountPaise)}` });

  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <CartCountSync count={0} />
      <TrackOnMount event="payment_succeeded" props={{ method: order.paymentMethod }} onceKey={order.orderNumber} />
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Thank you, {firstName}. Your order is placed.</h1>
      <p className="mt-3.5 text-lead">
        Order {order.orderNumber}
        {est.ok ? (
          <>
            {" "}arrives by <b className="font-semibold">{est.label}</b>.
          </>
        ) : (
          "."
        )}{" "}
        You can follow it from your account.
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_26.25rem] lg:gap-[4.5rem]">
        <div>
          <h2 className="mb-3.5 text-h3">Delivering to</h2>
          <p>
            {order.recipient}
            <br />
            {[order.line1, order.line2].filter(Boolean).join(", ")}
            <br />
            {order.city}, {order.state} {order.pin}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={`/orders/${order.orderNumber}`} className={primaryButton}>
              Track this order
            </Link>
            <Link href="/shop" className={outlineButton}>
              Continue shopping
            </Link>
          </div>
        </div>
        <div className="rounded-[0.875rem] bg-blush p-6 lg:p-[1.875rem]">
          <SummaryList rows={rows} deliveryPaise={order.deliveryPaise} totalPaise={order.totalPaise} />
        </div>
      </div>
    </div>
  );
}
