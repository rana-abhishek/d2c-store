import type { Metadata } from "next";
import Link from "next/link";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { notFound } from "next/navigation";
import { outlineButton } from "@/components/account/field";
import { Timeline } from "@/components/orders/timeline";
import { OrderSummaryCard } from "@/components/orders/summary";
import { PACKED_MESSAGE } from "@/lib/orders";
import { orderForRequest } from "@/server/orders/access";
import type { OrderDetail } from "@/server/orders/read";

export const metadata: Metadata = { title: "Your order | Kairi Lane", robots: { index: false, follow: false } };

const HEADLINE: Record<OrderDetail["status"], string> = {
  pending_payment: "is waiting for payment",
  placed: "is placed",
  packed: "is packed",
  shipped: "is on its way",
  delivered: "was delivered",
  cancelled: "was cancelled",
  payment_failed: "did not go through",
};

const NOTICE: Record<string, string> = {
  cancelled: "Your order is cancelled. The jars are back on the shelf.",
  packed: PACKED_MESSAGE,
  gone: "That order was already cancelled.",
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ c?: string }> }) {
  const [{ orderNumber }, { c }] = await Promise.all([params, searchParams]);
  const access = await orderForRequest(orderNumber);
  if (!access) notFound();
  const { order } = access;
  const notice = c ? NOTICE[c] : undefined;
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      {c === "cancelled" ? <TrackOnMount event="order_cancelled" props={{}} onceKey={order.orderNumber} /> : null}
      <p>
        <Link href={access.by === "visitor" ? "/find-order" : "/orders"} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {access.by === "visitor" ? "Track another order" : "All orders"}
        </Link>
      </p>
      <h1 className="mt-4 text-[2.25rem] leading-tight lg:text-[3.75rem]">
        Order <span className="whitespace-nowrap">{order.orderNumber}</span> {HEADLINE[order.status]}
      </h1>
      {notice ? (
        <p role="status" className="mt-5 rounded-xl bg-blush px-5 py-4 font-medium">
          {notice}
        </p>
      ) : null}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_28rem] lg:gap-[4.5rem]">
        <div className="grid content-start gap-10">
          <section aria-labelledby="prog-h">
            <h2 id="prog-h" className="mb-4 text-[1.75rem]">
              Progress
            </h2>
            <Timeline order={order} />
          </section>
          <section aria-labelledby="addr-h">
            <h2 id="addr-h" className="mb-3 text-h3">
              Delivering to
            </h2>
            <address className="not-italic">
              <p>{order.recipient}</p>
              <p>{order.line1}</p>
              {order.line2 ? <p>{order.line2}</p> : null}
              <p>
                {order.city} {order.pin}
              </p>
              <p>{order.state}</p>
            </address>
          </section>
          {order.status === "placed" ? (
            <section aria-labelledby="cancel-h">
              <h2 id="cancel-h" className="mb-2 text-h3">
                Changed your mind?
              </h2>
              <p className="mb-3 text-muted">You can cancel until we pack your order.</p>
              <Link href={`/orders/${order.orderNumber}/cancel`} className={outlineButton}>
                Cancel this order
              </Link>
            </section>
          ) : order.status === "packed" || order.status === "shipped" ? (
            <p className="text-muted">{PACKED_MESSAGE}</p>
          ) : null}
        </div>
        <OrderSummaryCard order={order} />
      </div>
    </div>
  );
}
