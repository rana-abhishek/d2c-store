"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { loginAndAdd, sampleAndAdd } from "@/app/cart/actions";
import { ErrorBox, ErrorSummary, Field, primaryButton } from "@/components/account/field";
import { GoogleSignIn } from "@/components/account/google-button";
import { SampleShopperForm } from "@/components/account/sample-shopper";
import { PackArt } from "@/components/product/pack-art";
import { formatPaise } from "@/lib/money";
import { idleAdd, type AddState } from "./state";

export type PanelItem = { sizeId: string; qty: number; productName: string; sizeLabel: string; pricePaise: number; packArt: string; next: string };

const PASSWORD_NOTE = "At least 10 characters. Please don’t reuse one from another site.";

/**
 * Drawing 4: "Log in to add this to your cart". A modal dialog (focus is trapped and Escape closes it, both by the browser),
 * a bottom sheet on phones. One server action logs in or creates the account and then adds the item, so the shopper
 * stays on the page. Rendered only while open. The parent puts focus back on its button when `onClose` runs.
 */
export function LoginPanel({ item, onClose, onAdded, google }: { item: PanelItem; onClose: () => void; onAdded: (s: AddState) => void; google?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"login" | "create">("login");
  const titleId = useId();
  const [state, action, pending] = useActionState(async (prev: AddState, form: FormData) => {
    const next = await loginAndAdd(prev, form);
    // Any answer other than "log in again" means the session started, so close and show the result at the button.
    if (next.status !== "login") onAdded(next);
    return next;
  }, idleAdd);
  const [sampleState, sampleAction, samplePending] = useActionState(async (prev: AddState, form: FormData) => {
    const next = await sampleAndAdd(prev, form);
    if (next.status !== "login") onAdded(next);
    return next;
  }, idleAdd);
  const form = state.form ?? {};
  const e = form.fieldErrors ?? {};

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const tab = (m: "login" | "create", label: string) => (
    <button
      type="button"
      role="tab"
      id={`${titleId}-${m}`}
      aria-selected={mode === m}
      aria-controls={`${titleId}-panel`}
      tabIndex={mode === m ? 0 : -1}
      onClick={() => setMode(m)}
      className={`min-h-11 border-b-[3px] pb-2 pt-2 ${mode === m ? "border-plum font-semibold" : "border-transparent"}`}
    >
      {label}
    </button>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(ev) => ev.target === ev.currentTarget && ev.currentTarget.close()}
      className="m-auto max-h-[92dvh] w-[31.25rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl bg-white p-0 text-plum backdrop:bg-[rgba(43,10,21,0.62)] max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:m-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-[1.25rem]"
    >
      <div className="p-10 max-sm:p-5 max-sm:pb-7">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-[1.875rem] leading-tight sm:text-[2.375rem]">
          Log in to add this to your cart
        </h2>
        <button type="button" onClick={() => dialogRef.current?.close()} className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center text-[1.5rem] leading-none" aria-label="Close">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className="mt-4 flex items-center gap-4 rounded-[10px] bg-blush px-4 py-3">
        <PackArt art={item.packArt} className="h-12 w-auto shrink-0" />
        <span>
          <b className="font-semibold">{item.productName}</b>
          <br />
          {item.sizeLabel}, {formatPaise(item.pricePaise)}
        </span>
      </div>
      <div
        role="tablist"
        aria-label="Log in or create an account"
        className="mt-5 flex gap-6 border-b border-rule"
        onKeyDown={(ev) => {
          if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
            ev.preventDefault();
            const m = mode === "login" ? "create" : "login";
            setMode(m);
            document.getElementById(`${titleId}-${m}`)?.focus();
          }
        }}
      >
        {tab("login", "Log in")}
        {tab("create", "Create account")}
      </div>
      <div id={`${titleId}-panel`} role="tabpanel" aria-labelledby={`${titleId}-${mode}`}>
      {google ? (
        <div className="mt-5">
          <GoogleSignIn next={item.next} method="post">
            <input type="hidden" name="sizeId" value={item.sizeId} />
            <input type="hidden" name="qty" value={item.qty} />
          </GoogleSignIn>
        </div>
      ) : null}
      <form action={action} noValidate>
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="sizeId" value={item.sizeId} />
        <input type="hidden" name="qty" value={item.qty} />
        {form.error ? <ErrorBox title={form.hint ? form.error : undefined}>{form.hint ?? form.error}</ErrorBox> : null}
        <ErrorSummary errors={form.fieldErrors} />
        {state.status === "error" ? <ErrorBox>{state.message}</ErrorBox> : null}
        {mode === "create" ? <Field label="Name" name="name" autoComplete="name" required maxLength={80} defaultValue={form.values?.name} error={e.name} /> : null}
        <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={form.values?.email} error={e.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "create" ? "new-password" : "current-password"}
          required
          maxLength={200}
          minLength={mode === "create" ? 10 : undefined}
          hint={mode === "create" ? PASSWORD_NOTE : undefined}
          error={e.password}
        />
        <button type="submit" disabled={pending} className={`${primaryButton} mt-7 w-full`}>
          {pending ? "Please wait…" : mode === "create" ? "Create account and add to cart" : "Log in and add to cart"}
        </button>
      </form>
      <SampleShopperForm action={sampleAction} pending={samplePending}>
        <input type="hidden" name="sizeId" value={item.sizeId} />
        <input type="hidden" name="qty" value={item.qty} />
        {sampleState.form?.error ? <ErrorBox>{sampleState.form.error}</ErrorBox> : null}
        {sampleState.status === "error" ? <ErrorBox>{sampleState.message}</ErrorBox> : null}
      </SampleShopperForm>
      </div>
      </div>
    </dialog>
  );
}
