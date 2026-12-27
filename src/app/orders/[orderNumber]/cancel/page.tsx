import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { outlineButton, primaryButton } from "@/components/account/field";
import { NarrowPage } from "@/components/account/narrow-page";
import { formatPaise } from "@/lib/money";
import { orderForRequest } from "@/server/orders/access";
import { cancelOrderAction } from "./actions";

export const metadata: Metadata = { title: "Cancel your order | Kairi Lane", robots: { index: false, follow: false } };

/** The confirm step. A plain form with a button, so it works without JavaScript. */
export default async function CancelPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const access = await orderForRequest((await params).orderNumber);
  if (!access) notFound();
  const { order } = access;
  // Anything other than "placed" cannot be cancelled: show the order page, which explains why.
  if (order.status !== "placed") redirect(`/orders/${order.orderNumber}${order.status === "cancelled" ? "?c=gone" : ["packed", "shipped", "delivered"].includes(order.status) ? "?c=packed" : ""}`);
  return (
    <NarrowPage title="Cancel this order?" lead={`Order ${order.orderNumber}, ${formatPaise(order.totalPaise)}. The jars go back on the shelf. This cannot be undone.`}>
      <form action={cancelOrderAction} className="mt-7 grid gap-3">
        <input type="hidden" name="orderNumber" value={order.orderNumber} />
        <button type="submit" className={`${primaryButton} w-full`}>
          Yes, cancel my order
        </button>
        <Link href={`/orders/${order.orderNumber}`} className={`${outlineButton} w-full`}>
          No, keep my order
        </Link>
      </form>
    </NarrowPage>
  );
}
