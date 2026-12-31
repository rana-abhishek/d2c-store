"use client";

import { useActionState } from "react";
import { viewDemoAdmin } from "@/app/admin/login/actions";
import { ErrorBox, outlineButton } from "./field";
import type { FormState } from "./state";

const none: FormState = {};

export function DemoAdminForm() {
  const [state, action, pending] = useActionState(viewDemoAdmin, none);
  return (
    <form action={action} className="mt-6">
      {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
      <button type="submit" disabled={pending} className={`${outlineButton} w-full`}>
        {pending ? "Please wait…" : "View the admin (demo)"}
      </button>
      <p className="mt-2 text-muted">See how the store owner runs the shop. View only, with sample orders.</p>
    </form>
  );
}
