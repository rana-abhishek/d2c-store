import { formatDayTime } from "@/lib/orders";
import type { OrderDetail } from "@/server/orders/read";

/** Placed, Packed, Shipped, Delivered. A step is reached when its date is set. Cancelled and failed orders get a plain box instead. */
export function Timeline({ order }: { order: OrderDetail }) {
  if (order.status === "cancelled" || order.status === "payment_failed") {
    const failed = order.status === "payment_failed";
    const at = failed ? order.paymentFailedAt : order.cancelledAt;
    return (
      <div className="rounded-xl border-[1.5px] border-[#B3261E] bg-[#FBE4DF] px-5 py-4 text-[#7D1710]">
        <p className="font-semibold">{failed ? "Payment failed" : "Cancelled"}</p>
        <p>
          {failed ? "The payment did not go through, so no order was placed." : "This order was cancelled and will not be sent."}
          {at ? ` ${formatDayTime(at)}` : ""}
        </p>
      </div>
    );
  }
  const steps = [
    { name: "Placed", at: order.placedAt },
    { name: "Packed", at: order.packedAt },
    { name: "Shipped", at: order.shippedAt },
    { name: "Delivered", at: order.deliveredAt },
  ];
  const current = steps.reduce((last, s, i) => (s.at ? i : last), -1);
  return (
    <ol aria-label="Order progress" className="grid gap-0">
      {steps.map((s, i) => (
        <li key={s.name} aria-current={i === current ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
          <span aria-hidden="true" className="relative z-10 mt-1 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-plum bg-white">
            {s.at ? <span className="size-2.5 rounded-full bg-plum" /> : null}
          </span>
          {i < steps.length - 1 ? <span aria-hidden="true" className="absolute left-[0.5625rem] top-6 h-full w-px bg-rule" /> : null}
          <div>
            <p className={s.at ? "font-semibold" : "text-muted"}>
              {s.name}
              {s.at ? null : <span className="sr-only">, not yet</span>}
            </p>
            <p className="text-muted">{s.at ? formatDayTime(s.at) : "Not yet"}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
