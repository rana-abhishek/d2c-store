import { formatPaise } from "@/lib/money";
import type { OrderDetail, OrderLine } from "@/server/orders/read";

const row = "flex justify-between gap-4 py-1.5";
const METHOD = { upi: "UPI", card: "Card", netbanking: "Net banking", cod: "Cash on delivery" } as const;

function Line({ line }: { line: OrderLine }) {
  return (
    <li className={row}>
      <span>
        {line.productName}, {line.sizeLabel}
        <span className="text-muted"> × {line.qty}</span>
      </span>
      <span>{formatPaise(line.unitPricePaise * line.qty)}</span>
    </li>
  );
}

/** Items, gift boxes with their jars, and the money lines. Everything comes from the order row as stored. */
export function OrderSummaryCard({ order }: { order: OrderDetail }) {
  return (
    <section aria-labelledby="sum-h" className="self-start rounded-[14px] bg-blush p-6">
      <h2 id="sum-h" className="mb-3 text-h3">
        Order summary
      </h2>
      <ul>
        {order.lines.map((l, i) => (
          <Line key={i} line={l} />
        ))}
        {order.boxes.map((b) => (
          <li key={b.group} className="py-1.5">
            <div className="flex justify-between gap-4">
              <span>{b.label}</span>
              <span>{formatPaise(b.pricePaise)}</span>
            </div>
            <ul className="mt-1 list-disc pl-5 text-muted">
              {b.jars.map((j, i) => (
                <li key={i}>
                  {j.productName}, {j.sizeLabel} × {j.qty}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <dl className="mt-3 border-t border-rule pt-3">
        <div className={row}>
          <dt>Subtotal</dt>
          <dd>{formatPaise(order.subtotalPaise)}</dd>
        </div>
        {order.discountPaise > 0 ? (
          <div className={row}>
            <dt>{order.discountCode ? `Code ${order.discountCode}` : "Discount"}</dt>
            <dd>
              <span aria-hidden="true">−</span>
              <span className="sr-only">minus </span>
              {formatPaise(order.discountPaise)}
            </dd>
          </div>
        ) : null}
        <div className={row}>
          <dt>Delivery</dt>
          <dd>{order.deliveryPaise > 0 ? formatPaise(order.deliveryPaise) : "Free"}</dd>
        </div>
        <div className={`${row} border-t border-rule pt-3 text-h3`}>
          <dt>Total</dt>
          <dd>{formatPaise(order.totalPaise)}</dd>
        </div>
      </dl>
      <p className="text-small text-muted">Includes GST</p>
      <p className="mt-3">
        <span className="text-muted">Payment: </span>
        {METHOD[order.paymentMethod]}
      </p>
    </section>
  );
}
