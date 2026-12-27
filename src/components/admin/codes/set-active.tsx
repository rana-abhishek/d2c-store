import { outlineButton } from "@/components/account/field";
import { toggleCode } from "@/app/admin/(panel)/codes/actions";

export function SetActive({ code, active }: { code: string; active: boolean }) {
  return (
    <form action={toggleCode} className="flex items-center gap-3">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="active" value={String(!active)} />
      <span className={`rounded-pill px-3.5 py-1 text-small font-medium ${active ? "bg-[#DDEFDC] text-[#1D5424]" : "bg-[#EFE3E7] text-[#5E3A47]"}`}>{active ? "On" : "Off"}</span>
      <button type="submit" className={outlineButton}>
        {active ? "Turn off" : "Turn on"}<span className="sr-only"> {code}</span>
      </button>
    </form>
  );
}
