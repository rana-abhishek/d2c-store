"use client";

import { Reveal } from "@/components/admin/reveal";
import { useActionState } from "react";
import { DoneBox, ErrorBox, ErrorSummary, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";

export function CategoryForm({ category, action }: { category?: { name: string; hindiName: string }; action: (prev: FormState, form: FormData) => Promise<FormState> }) {
  const [state, run, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={run} noValidate className="max-w-xl">
      {state.error ? <Reveal on={state}><ErrorBox>{state.error}</ErrorBox></Reveal> : null}
      <ErrorSummary errors={fe} />
      {state.done ? <DoneBox>{state.done}</DoneBox> : null}
      <Field label="Name" name="name" required maxLength={60} defaultValue={state.values?.name ?? category?.name} error={fe.name} />
      <Field label="Name in Hindi (optional)" name="hindiName" maxLength={60} lang="hi" defaultValue={state.values?.hindiName ?? category?.hindiName} error={fe.hindiName} />
      <button type="submit" disabled={pending} className={`${primaryButton} mt-8`}>{pending ? "Saving…" : "Save category"}</button>
    </form>
  );
}
