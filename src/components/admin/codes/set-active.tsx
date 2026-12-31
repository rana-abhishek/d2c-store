"use client";

import { useActionState } from "react";
import { ErrorBox, outlineButton } from "@/components/account/field";
import { Reveal } from "@/components/admin/reveal";
import type { FormState } from "@/components/account/state";
import { toggleCode } from "@/app/admin/(panel)/codes/actions";

const none: FormState = {};

export function SetActive({ code, active }: { code: string; active: boolean }) {
  const [state, action, pending] = useActionState(toggleCode, none);
  return (
    <form action={action}>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="active" value={String(!active)} />
      <div className="flex items-center gap-3">
        <span className={`rounded-pill px-3.5 py-1 text-small font-medium ${active ? "bg-[#DDEFDC] text-[#1D5424]" : "bg-[#EFE3E7] text-[#5E3A47]"}`}>{active ? "On" : "Off"}</span>
        <button type="submit" disabled={pending} className={outlineButton}>
          {active ? "Turn off" : "Turn on"}<span className="sr-only"> {code}</span>
        </button>
      </div>
      {state.error ? <Reveal on={state}><ErrorBox>{state.error}</ErrorBox></Reveal> : null}
    </form>
  );
}
