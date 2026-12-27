"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import type { FormState } from "@/components/account/state";
import { outlineButton } from "@/components/account/field";

/**
 * A button that asks first. The question is a native dialog (focus is trapped, Escape closes it).
 * With `ask` false the button just runs the action. The action runs on the server and checks the admin again.
 */
export function ConfirmAction({
  action, label, title, message, confirmLabel, danger = false, ask = true,
}: {
  action: (prev: FormState) => Promise<FormState>;
  label: string; title: string; message: string; confirmLabel: string; danger?: boolean; ask?: boolean;
}) {
  const [state, run, pending] = useActionState(action, {});
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (dialog.current?.open && !pending) dialog.current.close();
  }, [state, pending]);
  const solid = danger ? "bg-[#B3261E] text-white" : "bg-saffron text-plum";
  return (
    <span className="inline-block">
      {ask ? (
        <button ref={opener} type="button" className={outlineButton} onClick={() => dialog.current?.showModal()}>{label}</button>
      ) : (
        <form action={run}><button type="submit" disabled={pending} className={`${outlineButton} disabled:opacity-60`}>{label}</button></form>
      )}
      {state.error ? <span role="alert" className="mt-2 block text-small font-medium text-[#7D1710]">{state.error}</span> : null}
      {state.done ? <span role="status" className="mt-2 block text-small">{state.done}</span> : null}
      {ask ? (
        <dialog ref={dialog} aria-labelledby={titleId} onClose={() => opener.current?.focus()} className="m-auto w-[min(92vw,28rem)] rounded-xl border-[1.5px] border-plum bg-white p-6 text-plum backdrop:bg-plum/50">
          <h2 id={titleId} className="text-h3">{title}</h2>
          <p className="mt-3">{message}</p>
          <form action={run} className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={pending} className={`inline-flex min-h-12 items-center rounded-pill px-6 font-semibold disabled:opacity-60 ${solid}`}>{pending ? "Working…" : confirmLabel}</button>
            <button type="button" className={outlineButton} onClick={() => dialog.current?.close()}>Cancel</button>
          </form>
        </dialog>
      ) : null}
    </span>
  );
}
