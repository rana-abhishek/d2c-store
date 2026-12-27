"use client";

import { useActionState } from "react";
import { DoneBox, ErrorBox, Field, outlineButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { restoreStore } from "@/app/admin/(panel)/settings/actions";

const none: FormState = {};

export function RestoreForm() {
  const [s, action, pending] = useActionState(restoreStore, none);
  return (
    <form action={action} noValidate key={s.done ? "done" : "form"}>
      {s.error ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <Field label="Type RESTORE to confirm" name="confirm" required autoComplete="off" autoCapitalize="characters" spellCheck={false}
        hint="This cannot be undone." />
      <button type="submit" disabled={pending} className={`${outlineButton} mt-4 border-[#B3261E] text-[#7D1710]`}>
        {pending ? "Restoring…" : "Restore original store"}
      </button>
    </form>
  );
}
