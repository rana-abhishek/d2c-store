"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Shows only once scripts run (without them the values are still listed to type). Picks the method and fills the fields. */
export function FillButton({ method, fields, label }: { method: string; fields: Record<string, string>; label: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  if (!hydrated) return null;
  const fill = () => {
    (document.getElementById(`pm-${method}`) as HTMLInputElement | null)?.click();
    for (const [name, value] of Object.entries(fields)) {
      const el = document.getElementById(`f-${name}`) as HTMLInputElement | HTMLSelectElement | null;
      if (el) el.value = value;
    }
  };
  return (
    <button type="button" onClick={fill} aria-label={label} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-pill border-[1.5px] border-plum px-4 font-semibold">
      Fill in
    </button>
  );
}
