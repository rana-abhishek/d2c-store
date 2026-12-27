"use client";

import { useActionState } from "react";
import { track } from "@/lib/analytics/track";
import { applyCodeAction } from "@/app/cart/actions";
import type { CodeState } from "./state";

const none: CodeState = {};

/** Apply a discount code. The server checks it against the cart; works without JavaScript. */
export function CodeForm() {
  // Tracked here, not in an effect: on success the cart swaps this form out, so an effect would never run.
  const [state, action, pending] = useActionState(async (prev: CodeState, form: FormData) => {
    const result = await applyCodeAction(prev, form);
    if (result.done || result.error) track("discount_applied", { valid: !!result.done });
    return result;
  }, none);
  return (
    <form action={action} className="mt-6" noValidate>
      <label htmlFor="cart-code" className="block font-semibold">
        Discount code
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="cart-code"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          defaultValue={state.value}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "cart-code-error" : undefined}
          className={`min-h-12 min-w-0 flex-1 rounded-lg border-[1.5px] bg-white px-3.5 uppercase ${state.error ? "border-[#B3261E]" : "border-[#B995A2]"}`}
        />
        <button type="submit" disabled={pending} className="min-h-12 rounded-pill border-[1.5px] border-plum px-6 font-semibold disabled:opacity-60">
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      <p id="cart-code-error" role="alert" className={state.error ? "mt-2 text-small font-medium text-[#7D1710]" : "sr-only"}>
        {state.error}
      </p>
    </form>
  );
}
