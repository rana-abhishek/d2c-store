import Link from "next/link";
import { removeLineAction, setQtyAction } from "@/app/cart/actions";
import { PackArt } from "@/components/product/pack-art";
import { MAX_QTY } from "@/lib/cart";
import { formatPaise } from "@/lib/money";
import type { CartBox, CartItem } from "@/server/cart";

const removeButton = "inline-flex min-h-11 min-w-11 items-center underline underline-offset-4";

function RemoveForm({ lineId, label }: { lineId: string; label: string }) {
  return (
    <form action={removeLineAction}>
      <input type="hidden" name="lineId" value={lineId} />
      <button type="submit" className={removeButton} aria-label={`Remove ${label}`}>
        Remove
      </button>
    </form>
  );
}

/** − and + are submit buttons that carry the new quantity, so the stepper works without JavaScript. */
function QtyForm({ item }: { item: CartItem }) {
  const max = Math.min(MAX_QTY, item.stock);
  const btn = "grid size-11 place-items-center text-[1.375rem] leading-none disabled:opacity-40";
  return (
    <form action={setQtyAction} aria-label={`Quantity of ${item.productName}`} className="inline-flex items-center rounded-pill border-[1.5px] border-plum">
      <input type="hidden" name="lineId" value={item.lineId} />
      <button type="submit" name="qty" value={item.qty - 1} disabled={item.qty <= 1} className={btn} aria-label={`Fewer ${item.productName}`}>
        <span aria-hidden="true">−</span>
      </button>
      <span className="min-w-8 text-center" aria-live="polite">
        <span className="sr-only">Quantity </span>
        {item.qty}
      </span>
      <button type="submit" name="qty" value={item.qty + 1} disabled={item.qty >= max} className={btn} aria-label={`More ${item.productName}`}>
        <span aria-hidden="true">+</span>
      </button>
    </form>
  );
}

const rowBase = "grid grid-cols-[5.375rem_1fr] items-start gap-x-3.5 gap-y-3 border-t border-rule py-5 sm:grid-cols-[7.5rem_1fr_auto_auto] sm:items-center sm:gap-x-6 lg:py-[1.375rem]";

export function ItemRow({ item }: { item: CartItem }) {
  return (
    <li className={rowBase}>
      <div className="grid h-[6.25rem] place-items-center bg-blush sm:h-[8.125rem]">
        {item.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin photos come from an external blob store, not configured for next/image
          <img src={item.photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <PackArt art={item.packArt} className="h-[75%] w-auto" />
        )}
      </div>
      <div>
        <h3 className="font-sans text-[1.25rem] font-semibold leading-snug">
          <Link href={item.productHref} prefetch={false} className="inline-flex min-h-11 items-center hover:underline">
            {item.productName}
          </Link>
        </h3>
        <p className="text-muted">
          {item.sizeLabel}, {formatPaise(item.unitPaise)} each
        </p>
        {item.note ? (
          <p className={`mt-1 text-small ${item.available ? "text-muted" : "font-semibold text-[#7D1710]"}`}>{item.note}</p>
        ) : null}
        <RemoveForm lineId={item.lineId} label={item.productName} />
      </div>
      <div className="col-start-2 sm:col-start-auto">{item.available ? <QtyForm item={item} /> : null}</div>
      <b className="col-start-2 text-[1.25rem] font-semibold sm:col-start-auto sm:min-w-16 sm:text-right">{item.available ? formatPaise(item.linePaise) : null}</b>
    </li>
  );
}

export function BoxRow({ box }: { box: CartBox }) {
  return (
    <li className={rowBase}>
      <div className="grid h-[6.25rem] place-items-center bg-blush text-center text-small font-semibold sm:h-[8.125rem]">Gift box</div>
      <div>
        <h3 className="font-sans text-[1.25rem] font-semibold leading-snug">{box.label}</h3>
        <ul className="text-muted">
          {box.jars.map((j, i) => (
            <li key={i}>
              {j.qty > 1 ? `${j.qty} × ` : ""}
              {j.name}, {j.sizeLabel}
            </li>
          ))}
        </ul>
        {box.note ? <p className="mt-1 text-small">Note: “{box.note}”</p> : null}
        {box.unavailableNote ? <p className="mt-1 text-small font-semibold text-[#7D1710]">{box.unavailableNote}</p> : null}
        <RemoveForm lineId={box.lineId} label={box.label} />
      </div>
      <div className="hidden sm:block" />
      <b className="col-start-2 text-[1.25rem] font-semibold sm:col-start-auto sm:min-w-16 sm:text-right">{box.available ? formatPaise(box.linePaise) : null}</b>
    </li>
  );
}
