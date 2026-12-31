import { outlineButton } from "./field";

/** Shown wherever the shared demo account is in use. */
export const SAMPLE_NOTE = "Shared demo account: anyone can see what is saved in it. Please don’t enter real details.";

/**
 * "or" divider and the secondary "Try as sample shopper" button. A plain form, so it works without JavaScript.
 * Put it after (not inside) the email form. `children` are the hidden fields the action needs.
 */
export function SampleShopperForm({ action, pending, children }: { action: (form: FormData) => void; pending?: boolean; children?: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-muted" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-rule" aria-hidden="true" />
        <span aria-hidden="true">or</span>
        <span className="h-px flex-1 bg-rule" aria-hidden="true" />
      </div>
      <form action={action} className="mt-4">
        {children}
        <button type="submit" disabled={pending} className={`${outlineButton} w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum`}>
          {pending ? "Please wait…" : "Try as sample shopper"}
        </button>
        <p className="mt-2 text-muted">{SAMPLE_NOTE}</p>
      </form>
    </div>
  );
}

/** The same line, for pages shown while signed in as the sample shopper. */
export function SampleNote() {
  return (
    <p role="note" className="mt-3 text-muted">
      {SAMPLE_NOTE}
    </p>
  );
}
