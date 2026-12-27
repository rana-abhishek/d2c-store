"use client";

import { useFormStatus } from "react-dom";
import { primaryButton } from "@/components/account/field";

/**
 * The pay button and the "Confirming your payment" screen. The live region is always on the page, so the words are
 * announced when they appear. While pending the button is disabled, so it cannot be pressed twice.
 */
export function PayButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button type="submit" disabled={pending} className={`${primaryButton} mt-5 w-full`}>
        {pending ? "Confirming…" : label}
      </button>
      <div role="status" aria-live="polite">
        {pending ? (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 px-gutter text-center">
            <div aria-hidden="true" className="size-14 animate-spin rounded-full border-4 border-[#E8D5DC] border-t-saffron motion-reduce:animate-none" />
            <p className="mt-6 text-h3">Confirming your payment</p>
            <p className="mt-2 text-lead">This takes a few seconds. Please keep this page open.</p>
          </div>
        ) : null}
      </div>
    </>
  );
}
