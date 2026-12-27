"use client";

import { useActionState } from "react";
import { findOrderAction } from "@/app/find-order/actions";
import { ErrorBox, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";

const none: FormState = {};

export function FindOrderForm() {
  const [state, action, pending] = useActionState(findOrderAction, none);
  return (
    <form action={action} noValidate>
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <Field label="Order number" name="orderNumber" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="KL-001042" required maxLength={40} defaultValue={state.values?.orderNumber} />
      <Field label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="90000 00001" required maxLength={40} defaultValue={state.values?.phone} />
      <button type="submit" disabled={pending} className={`${primaryButton} mt-7 w-full`}>
        {pending ? "Looking…" : "Find my order"}
      </button>
    </form>
  );
}
