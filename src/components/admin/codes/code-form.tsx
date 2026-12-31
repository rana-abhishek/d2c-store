"use client";

import { useActionState, useEffect } from "react";
import { Reveal } from "@/components/admin/reveal";
import { ErrorBox, ErrorSummary, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { saveCode } from "@/app/admin/(panel)/codes/actions";

const none: FormState = {};
const sel = "min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5";

/** `initial` values are strings already in form shape (value in percent or rupees, dates as YYYY-MM-DD). */
export function CodeForm({ initial, editing }: { initial: Record<string, string>; editing?: string }) {
  const [state, action, pending] = useActionState(saveCode, none);
  const v = (k: string) => state.values?.[k] ?? initial[k] ?? "";
  const e = state.fieldErrors ?? {};
  const active = state.values ? state.values.active === "on" : initial.active !== "off";
  const hasErrors = Object.values(e).some(Boolean);
  useEffect(() => {
    if (hasErrors) document.getElementById("code-form-errors")?.focus();
  }, [hasErrors, state]);
  return (
    <form action={action} noValidate className="max-w-xl">
      {state.error ? <Reveal on={state}><ErrorBox>{state.error}</ErrorBox></Reveal> : null}
      <ErrorSummary id="code-form-errors" errors={e} />
      {editing ? <input type="hidden" name="editing" value={editing} /> : null}
      <Field label="Code" name="code" required maxLength={40} defaultValue={editing ?? v("code")} readOnly={!!editing} error={e.code} hint="Saved in capital letters. Shoppers type it at checkout." autoCapitalize="characters" />
      <div className="mt-5">
        <label htmlFor="f-kind" className="mb-1.5 block font-medium">Type</label>
        <select key={v("kind") || "percent"} id="f-kind" name="kind" defaultValue={v("kind") || "percent"} className={sel} aria-describedby={e.kind ? "f-kind-error" : undefined}>
          <option value="percent">Percent off</option>
          <option value="flat">Flat amount off (₹)</option>
        </select>
        {e.kind ? <p id="f-kind-error" className="mt-2 text-small font-medium text-[#7D1710]">{e.kind}</p> : null}
      </div>
      <Field label="Value" name="value" required inputMode="decimal" defaultValue={v("value")} error={e.value} hint="Percent: 1 to 100. Flat: rupees, such as 150." />
      <Field label="Minimum subtotal (₹)" name="minSubtotal" inputMode="decimal" defaultValue={v("minSubtotal")} error={e.minSubtotal} hint="Leave empty for no minimum." />
      <Field label="Starts on" name="startsAt" type="date" defaultValue={v("startsAt")} error={e.startsAt} />
      <Field label="Ends on" name="endsAt" type="date" defaultValue={v("endsAt")} error={e.endsAt} hint="The code works through the end of this day." />
      <Field label="Maximum uses" name="maxUses" inputMode="numeric" defaultValue={v("maxUses")} error={e.maxUses} hint="Leave empty for no limit." />
      <label className="mt-5 flex min-h-11 items-center gap-3">
        <input type="checkbox" name="active" defaultChecked={active} className="size-5" /> Code is on
      </label>
      <button type="submit" disabled={pending} className={`${primaryButton} mt-7`}>{pending ? "Saving…" : editing ? "Save changes" : "Add code"}</button>
    </form>
  );
}
