import Link from "next/link";
import { NOTE_MAX, finishReason } from "@/lib/gift-selection";
import { formatPaise } from "@/lib/money";
import type { Product } from "@/server/catalog";
import { PackArt } from "@/components/product/pack-art";
import { FinishButton } from "./gift-form";

const primary = "flex min-h-12 w-full items-center justify-center rounded-pill bg-saffron px-8 py-3 text-[1.1875rem] font-semibold text-plum";

export function BoxPanel({
  label, jars, picked, totalPaise, note, loginHref,
}: { label: string; jars: number; picked: Product[]; totalPaise: number; note: string; loginHref: string | null }) {
  const reason = finishReason(picked.length, jars);
  const slots = Array.from({ length: Math.max(jars, picked.length) }, (_, i) => picked[i]);
  return (
    <section id="your-box" aria-labelledby="box-title" className="rounded-2xl bg-blush p-6 lg:sticky lg:top-6">
      <h2 id="box-title" className="text-h3">
        Your box, {picked.length} of {jars} filled
      </h2>
      <p className="mt-1 text-small text-muted">{label}</p>
      <p role="status" aria-live="polite" className="sr-only">
        {picked.length} of {jars} jars in your box. {reason ?? "Your box is full."}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {slots.map((p, i) =>
          p ? (
            <li key={p.id} className="flex flex-col items-center rounded-lg bg-white p-3 text-center">
              <PackArt art={p.packArt} className="h-20 w-auto" />
              <span className="mt-2 text-small font-medium">{p.name}</span>
              <button type="submit" name="remove" value={p.id} aria-label={`Remove ${p.name} from box`} className="min-h-11 min-w-11 text-small underline underline-offset-4">
                Remove
              </button>
            </li>
          ) : (
            <li key={`empty-${i}`} className="grid min-h-32 place-items-center rounded-lg border-[1.5px] border-dashed border-[#B995A2] p-3 text-center text-small text-muted">
              {i === picked.length ? "Pick a jar" : "Empty slot"}
            </li>
          ),
        )}
      </ul>
      <div className="mt-5">
        <label htmlFor="gift-note" className="mb-1.5 block font-medium">
          Your note
        </label>
        <textarea
          id="gift-note"
          name="note"
          rows={3}
          maxLength={NOTE_MAX}
          defaultValue={note}
          aria-describedby="gift-note-hint"
          className="w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5"
        />
        <p id="gift-note-hint" className="mt-1 text-small text-muted">
          Printed on a card in the box. Up to {NOTE_MAX} characters. Press a jar or size button to keep it.
        </p>
      </div>
      <p className="mt-5 flex items-baseline justify-between text-lg">
        <span>So far</span>
        <span className="font-semibold">{formatPaise(totalPaise)}</span>
      </p>
      <p className="text-small text-muted">Includes the box and packing.</p>
      <div className="mt-4">
        {reason ? (
          <>
            <button type="button" disabled aria-describedby="finish-reason" className={`${primary} opacity-60`}>
              Add box to cart
            </button>
            <p id="finish-reason" className="mt-2 text-center font-medium">
              {reason}
            </p>
          </>
        ) : loginHref ? (
          <Link href={loginHref} className={primary}>
            Log in to add this box to your cart
          </Link>
        ) : (
          <FinishButton disabled={false} className={primary} jars={jars} />
        )}
      </div>
    </section>
  );
}
