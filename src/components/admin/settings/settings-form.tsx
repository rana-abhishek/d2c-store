"use client";

import { useActionState } from "react";
import { DoneBox, ErrorBox, ErrorSummary, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { saveSettings } from "@/app/admin/(panel)/settings/actions";

const none: FormState = {};
export type SettingsFormValues = {
  freeMin: string;
  fee: string;
  boxes: { label: string; jars: number; price: string }[];
  zones: { name: string; digits: string; min: number; max: number }[];
};

export function SettingsForm({ v }: { v: SettingsFormValues }) {
  const [s, action, pending] = useActionState(saveSettings, none);
  const fe = s.fieldErrors;
  return (
    <form action={action} noValidate>
      <ErrorSummary errors={fe} />
      {s.error && !fe ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <fieldset className="mt-6">
        <legend className="text-h3">Delivery</legend>
        <Field label="Free delivery above (₹)" name="free_min" inputMode="decimal" required defaultValue={v.freeMin} error={fe?.free_min} />
        <Field label="Delivery fee (₹)" name="delivery_fee" inputMode="decimal" required defaultValue={v.fee} error={fe?.delivery_fee} />
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-h3">Gift boxes</legend>
        {v.boxes.map((b, i) => (
          <div key={i} className="mt-4 grid gap-x-4 sm:grid-cols-3">
            <Field label={`Box ${i + 1} name`} name={`box_${i}_label`} required maxLength={60} defaultValue={b.label} error={fe?.[`box_${i}_label`]} />
            <Field label={`Box ${i + 1} jars`} name={`box_${i}_jars`} inputMode="numeric" required defaultValue={String(b.jars)} error={fe?.[`box_${i}_jars`]} />
            <Field label={`Box ${i + 1} price (₹)`} name={`box_${i}_price`} inputMode="decimal" required defaultValue={b.price} error={fe?.[`box_${i}_price`]} />
          </div>
        ))}
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-h3">Delivery time by PIN code</legend>
        {v.zones.map((z, i) => (
          <div key={i} className="mt-4">
            <p className="font-medium">{z.name} <span className="font-normal text-muted">(PIN codes starting {z.digits})</span></p>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label={`${z.name}: earliest, days`} name={`zone_${i}_min`} inputMode="numeric" required defaultValue={String(z.min)} error={fe?.[`zone_${i}_min`]} />
              <Field label={`${z.name}: latest, days`} name={`zone_${i}_max`} inputMode="numeric" required defaultValue={String(z.max)} error={fe?.[`zone_${i}_max`]} />
            </div>
          </div>
        ))}
      </fieldset>
      <button type="submit" disabled={pending} className={`${primaryButton} mt-8`}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
