import Link from "next/link";
import { makeDefaultAddress, removeAddress } from "@/app/account/actions";
import type { Address } from "@/server/auth/addresses";
import { textLink } from "./field";

/** One saved address with its actions. The buttons are plain forms, so they work without JavaScript. */
export function AddressCard({ address: a }: { address: Address }) {
  return (
    <li className="rounded-[14px] bg-blush p-6">
      <h3 className="mb-3 text-h3">
        {a.isDefault ? "Default address" : "Saved address"}
      </h3>
      <p>
        {a.recipient}
        <br />
        {a.line1}
        {a.line2 ? <>, {a.line2}</> : null}
        <br />
        {a.city}, {a.state} {a.pin}
        <br />
        <span className="text-muted">Phone {a.phone}</span>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <Link href={`/account/addresses/${a.id}`} className={textLink} aria-label={`Edit address for ${a.recipient}`}>
          Edit
        </Link>
        <form action={removeAddress}>
          <input type="hidden" name="id" value={a.id} />
          <button type="submit" className={textLink} aria-label={`Delete address for ${a.recipient}`}>
            Delete
          </button>
        </form>
        {a.isDefault ? null : (
          <form action={makeDefaultAddress}>
            <input type="hidden" name="id" value={a.id} />
            <button type="submit" className={textLink} aria-label={`Make the address for ${a.recipient} the default`}>
              Make default
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
