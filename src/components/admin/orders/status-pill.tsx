import { STATUS_LABEL } from "@/lib/orders";

const TONE: Record<string, string> = {
  placed: "bg-[#FDEBC0] text-[#6B4700]",
  delivered: "bg-[#DDEFDC] text-[#1D5424]",
  payment_failed: "bg-[#FBE4DF] text-[#7D1710]",
};

/** The status as a pill, like the drawings. The words carry the meaning; colour only backs them up. */
export function StatusPill({ status }: { status: keyof typeof STATUS_LABEL }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-pill px-3.5 py-1 text-small font-medium ${TONE[status] ?? "bg-[#EFE3E7] text-[#5E3A47]"}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
