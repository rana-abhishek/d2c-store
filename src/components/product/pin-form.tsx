"use client";
import { useActionState, useId } from "react";
import { checkPin, type PinState } from "./pin-action";

const btn = "inline-flex min-h-11 items-center justify-center rounded-pill bg-plum px-6 font-semibold text-white hover:brightness-110";

function Form({ state, action, pending, id, variant }: { state: PinState; action: (f: FormData) => void; pending: boolean; id: string; variant: "product" | "band" }) {
  const bad = state && !state.result.ok;
  return (
    <form action={action} className="flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={`${id}-pin`} className={variant === "band" ? "sr-only" : "block text-small font-semibold"}>
          PIN code
        </label>
        <input
          id={`${id}-pin`}
          name="pin"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={7}
          required
          defaultValue={state?.pin ?? ""}
          placeholder={variant === "band" ? "Enter PIN code" : undefined}
          aria-invalid={bad ? true : undefined}
          aria-describedby={`${id}-msg`}
          className="mt-1 min-h-11 w-full rounded-md border-[1.5px] border-plum bg-white px-4 text-body text-plum"
        />
      </div>
      <button type="submit" disabled={pending} className={`${btn} ${variant === "band" ? "" : "mt-6"}`}>
        Check date
      </button>
    </form>
  );
}

/** `initial` comes from the saved cookie (server-rendered). Without JavaScript the form still posts to the server action. */
export function PinForm({ initial, variant = "product" }: { initial: PinState; variant?: "product" | "band" }) {
  const [state, action, pending] = useActionState(checkPin, initial);
  const id = useId();
  const ok = state?.result.ok ? state.result : null;
  const error = state && !state.result.ok ? state.result.error : null;
  const form = <Form state={state} action={action} pending={pending} id={id} variant={variant} />;
  return (
    <div className={variant === "band" ? "w-full max-w-[28.75rem]" : "mt-6 rounded-lg bg-blush px-5 py-4 text-small"}>
      {/* Two live regions, always in the DOM: the date is polite, an error interrupts. */}
      <div id={`${id}-msg`} className={variant === "band" ? "mb-3 min-h-6" : undefined}>
        <div role="status">
          {ok ? (
            <p>
              <b className="font-semibold">
                Delivery to {state!.pin} by {ok.label}
              </b>
            </p>
          ) : null}
        </div>
        <div role="alert">{error ? <p className="font-semibold">{error}</p> : null}</div>
      </div>
      {ok ? (
        <details className="mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">Change PIN code</summary>
          {form}
        </details>
      ) : (
        <div className={error ? "mt-2" : undefined}>
          {variant === "product" && !error ? <p className="mb-2 font-semibold">Check delivery date</p> : null}
          {form}
        </div>
      )}
    </div>
  );
}
