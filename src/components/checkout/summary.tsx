import { formatPaise } from "@/lib/money";

export type SummaryRow = { key: string; label: string; amount: string };
const sl = "flex justify-between gap-4 py-1.5";

/** The order summary box content (lines, delivery, total), shared by checkout and the order placed page. */
export function SummaryList({ rows, deliveryPaise, totalPaise }: { rows: SummaryRow[]; deliveryPaise: number; totalPaise: number }) {
  return (
    <>
      <h2 className="mb-3.5 text-h3">Order summary</h2>
      <dl>
        {rows.map((r) => (
          <div key={r.key} className={sl}>
            <dt>{r.label}</dt>
            <dd>{r.amount}</dd>
          </div>
        ))}
        <div className={sl}>
          <dt>Delivery</dt>
          <dd>{deliveryPaise === 0 ? "Free" : formatPaise(deliveryPaise)}</dd>
        </div>
        <div className="mt-3 flex justify-between gap-4 border-t-[1.5px] border-plum pt-4 text-[1.4375rem] font-semibold">
          <dt>Total</dt>
          <dd>{formatPaise(totalPaise)}</dd>
        </div>
      </dl>
      <p className="mt-1 text-small text-muted">Includes GST</p>
    </>
  );
}
