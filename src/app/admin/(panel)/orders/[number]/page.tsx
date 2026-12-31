import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusActions } from "@/components/admin/orders/status-actions";
import { StatusPill } from "@/components/admin/orders/status-pill";
import { formatPaise } from "@/lib/money";
import { formatDayTime } from "@/lib/orders";
import { METHOD_LABELS, isPaymentMethod } from "@/server/payment";
import { requireAdmin } from "@/server/admin/guard";
import { canCancel, getOrder, NEXT_STATUS, type OrderItem } from "@/server/admin/orders";

export const dynamic = "force-dynamic";

const NEXT_LABEL = { packed: "Mark as packed", shipped: "Mark as shipped", delivered: "Mark as delivered" } as const;

function Item({ i }: { i: OrderItem }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-rule py-3">
      <span><b className="font-semibold">{i.productName}</b>, {i.sizeLabel}</span>
      <span>Qty {i.qty} × {formatPaise(i.unitPaise)}</span>
    </li>
  );
}

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const admin = await requireAdmin();
  const o = await getOrder((await params).number, undefined, admin.role === "viewer");
  if (!o) notFound();
  const next = o.status in NEXT_STATUS ? NEXT_STATUS[o.status as keyof typeof NEXT_STATUS] : null;
  const groups = [...new Set(o.items.map((i) => i.giftGroup))];
  return (
    <>
      <Link href="/admin/orders" className="inline-flex min-h-11 items-center underline underline-offset-4">← All orders</Link>
      <h1 className="text-h1 leading-tight lg:text-5xl">Order {o.number}</h1>

      <div className="mt-9 grid gap-10 lg:grid-cols-[1fr_20.5rem]">
        <section aria-labelledby="items">
          <h2 id="items" className="text-h3">Items</h2>
          {groups.map((g) => {
            const rows = o.items.filter((i) => i.giftGroup === g);
            const box = rows.find((i) => i.giftBoxLabel);
            return (
              <div key={g ?? "single"} className="mt-3">
                {g !== null ? (
                  <p className="font-semibold">Gift box: {box?.giftBoxLabel}{box?.giftBoxPaise != null ? ` (${formatPaise(box.giftBoxPaise)})` : ""}</p>
                ) : null}
                {box?.giftBoxNote ? <p className="text-muted">Note: “{box.giftBoxNote}”</p> : null}
                <ul className="border-t border-rule">{rows.map((i, n) => <Item key={n} i={i} />)}</ul>
              </div>
            );
          })}
          <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-1">
            <dt>Subtotal</dt><dd>{formatPaise(o.subtotalPaise)}</dd>
            <dt>Discount{o.discountCode ? ` (${o.discountCode})` : ""}</dt><dd>−{formatPaise(o.discountPaise)}</dd>
            <dt>Delivery</dt><dd>{formatPaise(o.deliveryPaise)}</dd>
            <dt className="font-semibold">Total</dt><dd className="font-semibold">{formatPaise(o.totalPaise)}</dd>
          </dl>
        </section>

        <div className="space-y-4">
          <section aria-labelledby="state" className="rounded-2xl bg-blush p-6">
            <h2 id="state" className="sr-only">Status</h2>
            <StatusPill status={o.status} />
            <p className="mt-3">{isPaymentMethod(o.paymentMethod) ? METHOD_LABELS[o.paymentMethod] : o.paymentMethod}{o.paymentRef ? `, ref ${o.paymentRef}` : ""}</p>
            <StatusActions number={o.number} status={o.status} nextStatus={next} nextLabel={next ? NEXT_LABEL[next] : null} canCancel={canCancel(o.status)} />
          </section>
          <section aria-labelledby="ship" className="rounded-2xl bg-blush p-6">
            <h2 id="ship" className="text-h3">Deliver to</h2>
            <address className="mt-3 not-italic">
              {o.recipient}<br />{o.line1}<br />{o.line2 ? <>{o.line2}<br /></> : null}{o.city}, {o.state} {o.pin}<br />
              {o.phone}<br />{o.email}
            </address>
          </section>
          <section aria-labelledby="tl">
            <h2 id="tl" className="text-h3">Timeline</h2>
            <ol className="mt-3 border-t border-rule">
              {o.timeline.map((t) => (
                <li key={t.label} className="flex justify-between gap-4 border-b border-rule py-2"><span>{t.label}</span><span className="text-muted">{formatDayTime(t.at)}</span></li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
