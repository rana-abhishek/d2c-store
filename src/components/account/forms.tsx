"use client";

import Link from "next/link";
import { useActionState } from "react";
import { changePassword, deleteAccount, saveAddress } from "@/app/account/actions";
import { createAccount } from "@/app/create-account/actions";
import { login, trySampleShopper } from "@/app/login/actions";
import type { Address } from "@/server/auth/addresses";
import { DoneBox, ErrorBox, ErrorSummary, Field, outlineButton, primaryButton } from "./field";
import { GoogleSignIn } from "./google-button";
import { SampleShopperForm } from "./sample-shopper";
import type { FormState } from "./state";

const none: FormState = {};
const PASSWORD_NOTE = "At least 10 characters. Please don’t reuse one from another site.";

export function LoginForm({ next, google, notice }: { next: string; google?: boolean; notice?: string }) {
  const [state, action, pending] = useActionState(login, none);
  const [sample, sampleAction, samplePending] = useActionState(trySampleShopper, none);
  return (
    <>
      {notice ? <ErrorBox>{notice}</ErrorBox> : null}
      {google ? <GoogleSignIn next={next} /> : null}
      <form action={action} noValidate>
        <input type="hidden" name="next" value={next} />
        {state.error ? <ErrorBox title={state.hint ? state.error : undefined}>{state.hint ?? state.error}</ErrorBox> : null}
        <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.values?.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
        <button type="submit" disabled={pending} className={`${primaryButton} mt-7 w-full`}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <SampleShopperForm action={sampleAction} pending={samplePending}>
        <input type="hidden" name="next" value={next} />
        {sample.error ? <ErrorBox>{sample.error}</ErrorBox> : null}
      </SampleShopperForm>
    </>
  );
}

export function CreateAccountForm({ next, google }: { next: string; google?: boolean }) {
  const [state, action, pending] = useActionState(createAccount, none);
  const e = state.fieldErrors ?? {};
  return (
    <>
    {google ? <GoogleSignIn next={next} /> : null}
    <form action={action} noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <ErrorSummary errors={state.fieldErrors} />
      <Field label="Name" name="name" autoComplete="name" required maxLength={80} defaultValue={state.values?.name} error={e.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.values?.email} error={e.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        maxLength={200}
        hint={PASSWORD_NOTE}
        error={e.password}
      />
      <button type="submit" disabled={pending} className={`${primaryButton} mt-7 w-full`}>
        {pending ? "Creating…" : "Create account"}
      </button>
    </form>
    </>
  );
}

export function AddressForm({ address }: { address?: Address }) {
  const [state, action, pending] = useActionState(saveAddress, none);
  const e = state.fieldErrors ?? {};
  const v = (k: keyof Address) => state.values?.[k] ?? (address ? String(address[k]) : "");
  return (
    <form action={action} noValidate>
      {address ? <input type="hidden" name="id" value={address.id} /> : null}
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <ErrorSummary errors={state.fieldErrors} />
      <Field label="Name of the person receiving" name="recipient" autoComplete="name" required maxLength={80} defaultValue={v("recipient")} error={e.recipient} />
      <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" required maxLength={30} defaultValue={v("phone")} error={e.phone} />
      <Field label="Address line 1" name="line1" autoComplete="address-line1" required maxLength={120} defaultValue={v("line1")} error={e.line1} />
      <Field label="Address line 2 (optional)" name="line2" autoComplete="address-line2" maxLength={120} defaultValue={v("line2")} error={e.line2} />
      <Field label="City" name="city" autoComplete="address-level2" required maxLength={60} defaultValue={v("city")} error={e.city} />
      <Field label="State" name="state" autoComplete="address-level1" required maxLength={60} defaultValue={v("state")} error={e.state} />
      <Field label="PIN code" name="pin" inputMode="numeric" autoComplete="postal-code" required maxLength={6} pattern="[0-9]{6}" defaultValue={v("pin")} error={e.pin} />
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Save address"}
        </button>
        <Link href="/account" className={outlineButton}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, none);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate>
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      {state.done ? <DoneBox>{state.done}</DoneBox> : null}
      <ErrorSummary errors={state.fieldErrors} />
      <Field label="Current password" name="current" type="password" autoComplete="current-password" required maxLength={200} error={e.current} />
      <Field label="New password" name="next" type="password" autoComplete="new-password" required minLength={10} maxLength={200} hint={PASSWORD_NOTE} error={e.next} />
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Change password"}
        </button>
        <Link href="/account" className={outlineButton}>
          Back to account
        </Link>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ googleOnly }: { googleOnly?: boolean }) {
  const [state, action, pending] = useActionState(deleteAccount, none);
  return (
    <form action={action} noValidate>
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <ErrorSummary errors={state.fieldErrors} />
      {googleOnly ? (
        <Field label="Type DELETE to confirm" name="confirm" autoComplete="off" required maxLength={20} error={state.fieldErrors?.confirm} />
      ) : (
        <Field label="Your password" name="password" type="password" autoComplete="current-password" required maxLength={200} error={state.fieldErrors?.password} />
      )}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-pill bg-[#B3261E] px-8 py-3 text-[1.1875rem] font-semibold text-white disabled:opacity-60">
          {pending ? "Deleting…" : "Delete my account"}
        </button>
        <Link href="/account" className={outlineButton}>
          Keep my account
        </Link>
      </div>
    </form>
  );
}
