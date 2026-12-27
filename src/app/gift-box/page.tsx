import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorBox } from "@/components/account/field";
import { BoxPanel } from "@/components/gift-box/box-panel";
import { GiftForm } from "@/components/gift-box/gift-form";
import { JarCard } from "@/components/gift-box/jar-card";
import { GIFT_BOX_CATEGORIES, giftBoxPrice, giftJarSize } from "@/lib/gift-box";
import { giftBoxHref, parseGiftSelection } from "@/lib/gift-selection";
import { getShopper } from "@/server/auth/session";
import { listProducts } from "@/server/catalog";
import { getGiftBoxes } from "@/server/settings";

export const metadata: Metadata = { title: "Build a gift box | Kairi Lane", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  count: "Your box does not have the right number of jars. Check it and try again.",
  category: "Only pickles and chutneys can go in a gift box.",
  out_of_stock: "One of the jars just sold out. Swap it for another.",
  unavailable: "One of the jars is no longer available. Swap it for another.",
  note: "Your note is too long. Keep it to 200 characters.",
  unknown_box: "That box size is not available. Pick a size below.",
};

export default async function GiftBoxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) for (const x of Array.isArray(v) ? v : v === undefined ? [] : [v]) q.append(k, x);
  const boxes = await getGiftBoxes();
  const sel = parseGiftSelection(q, boxes);
  // Buttons from a page without JavaScript arrive as ?add= / ?remove= / ?size=; turn them into the shareable URL.
  if (q.has("add") || q.has("remove") || q.has("size")) redirect(giftBoxHref(sel));
  const box = boxes.find((b) => b.key === sel.boxKey);
  if (!box) {
    return (
      <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
        <h1 className="text-[2.5rem] leading-tight lg:text-[3.625rem]">Build a gift box</h1>
        <p className="mt-4 text-lead">Gift boxes are not available right now. Please come back soon.</p>
      </div>
    );
  }
  const [products, shopper] = await Promise.all([listProducts(), getShopper()]);
  const eligible = products.filter((p) => GIFT_BOX_CATEGORIES.includes(p.categorySlug));
  const picked = sel.jarIds.flatMap((id) => eligible.find((p) => p.id === id) ?? []);
  const jarPrices = picked.flatMap((p) => giftJarSize(p.sizes) ?? []);
  const totalPaise = picked.length ? giftBoxPrice(box, jarPrices) : 0;
  const href = giftBoxHref({ ...sel, jarIds: picked.map((p) => p.id) });
  const error = typeof raw.error === "string" ? ERRORS[raw.error] : undefined;
  const full = picked.length >= box.jars;
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.625rem]">Build a gift box</h1>
      <p className="mt-3 text-lead">Pick the size, then fill it with pickles and chutneys.</p>
      {error ? <ErrorBox title="We could not add your box.">{error}</ErrorBox> : null}
      <GiftForm>
        <input type="hidden" name="box" value={box.key} />
        {picked.map((p) => (
          <input key={p.id} type="hidden" name="jar" value={p.id} />
        ))}
        <div role="group" aria-label="Box size" className="mt-6 flex flex-wrap gap-3">
          {boxes.map((b) => (
            <button
              key={b.key}
              type="submit"
              name="size"
              value={b.key}
              aria-pressed={b.key === box.key}
              className={`min-h-11 rounded-pill border-[1.5px] border-plum px-5 font-semibold ${b.key === box.key ? "bg-plum text-white" : "hover:bg-blush"}`}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-12">
          <ul className="grid grid-cols-2 gap-x-3.5 gap-y-7 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-11">
            {eligible.map((p) => (
              <JarCard key={p.id} product={p} chosen={picked.some((x) => x.id === p.id)} full={full} />
            ))}
          </ul>
          <BoxPanel
            label={box.label}
            jars={box.jars}
            picked={picked}
            totalPaise={totalPaise}
            note={sel.note}
            loginHref={shopper ? null : `/login?next=${encodeURIComponent(href.length <= 500 ? href : giftBoxHref({ ...sel, jarIds: picked.map((p) => p.id), note: "" }))}`}
          />
        </div>
      </GiftForm>
    </div>
  );
}
