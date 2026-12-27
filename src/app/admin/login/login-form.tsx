"use client";

import { useActionState } from "react";
import { ErrorBox, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { adminLogin } from "./actions";

const none: FormState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLogin, none);
  return (
    <form action={action} noValidate>
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <Field label="Email" name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={state.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
      <button type="submit" disabled={pending} className={`${primaryButton} mt-7 w-full`}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
