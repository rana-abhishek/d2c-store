"use client";

import { Reveal } from "@/components/admin/reveal";
import { useActionState } from "react";
import { DoneBox, ErrorBox, outlineButton, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { moveOrder } from "@/app/admin/(panel)/orders/[number]/actions";

const none: FormState = {};

/** The forward button (if any) and Cancel (if still allowed). The server re-checks both; this only decides what to show. */
export function StatusActions({ number, status, nextStatus, nextLabel, canCancel }: {
  number: string; status: string; nextStatus: string | null; nextLabel: string | null; canCancel: boolean;
}) {
  const [state, action, pending] = useActionState(moveOrder, none);
  if (!nextStatus && !canCancel) return <p className="mt-4 text-muted">No further changes are possible for this order.</p>;
  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="from" value={status} />
      <div className="flex flex-col gap-3">
        {nextStatus ? (
          <button type="submit" name="to" value={nextStatus} disabled={pending} className={`${primaryButton} w-full`}>{nextLabel}</button>
        ) : null}
        {canCancel ? (
          <button
            type="submit" name="to" value="cancelled" disabled={pending} className={`${outlineButton} w-full`}
            onClick={(e) => { if (!window.confirm("Cancel this order? Stock goes back and the code use is given back.")) e.preventDefault(); }}
          >
            Cancel order
          </button>
        ) : null}
      </div>
      {state.error ? <Reveal on={state}><ErrorBox>{state.error}</ErrorBox></Reveal> : null}
      {state.done ? <DoneBox>{state.done}</DoneBox> : null}
    </form>
  );
}
