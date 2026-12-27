import { outlineButton } from "@/components/account/field";
import { toggleCode } from "@/app/admin/(panel)/codes/actions";

export function SetActive({ code, active }: { code: string; active: boolean }) {
  return (
    <form action={toggleCode} className="flex items-center gap-3">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="active" value={String(!active)} />
      <span className="font-medium">{active ? "On" : "Off"}</span>
      <button type="submit" className={outlineButton}>
        {active ? "Turn off" : "Turn on"}<span className="sr-only"> {code}</span>
      </button>
    </form>
  );
}
