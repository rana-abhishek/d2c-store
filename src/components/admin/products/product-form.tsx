"use client";

import { Reveal } from "@/components/admin/reveal";
import { useActionState, useState } from "react";
import { DoneBox, ErrorBox, ErrorSummary, Field, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { Select, TextArea } from "./fields";

export type FormProduct = {
  name: string; categoryId: string; shortLine: string; description: string; ingredients: string; allergens: string;
  shelfLife: string; storage: string; spiceLevel: number; photoUrl: string | null;
  sizes: { id: string; label: string; grams: number; pricePaise: number; stock: number; active: boolean }[];
};
type Row = { id: string; label: string; grams: string; price: string; stock: string; active: boolean };

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));
const blank = (): Row => ({ id: "", label: "", grams: "", price: "", stock: "0", active: true });

export function ProductForm({
  product, categories, action, uploadReady,
}: {
  product?: FormProduct;
  categories: { id: string; name: string; status: string }[];
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  uploadReady: boolean;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [rows, setRows] = useState<Row[]>(
    product?.sizes.length
      ? product.sizes.map((s) => ({ id: s.id, label: s.label, grams: String(s.grams), price: rupees(s.pricePaise), stock: String(s.stock), active: s.active }))
      : [blank()],
  );
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const v = (k: keyof FormProduct, fallback = "") => state.values?.[k] ?? (product ? String(product[k] ?? fallback) : fallback);
  const fe = state.fieldErrors ?? {};
  const sizeErrors = Object.entries(fe).filter(([k]) => k.startsWith("size"));

  return (
    <form action={run} noValidate encType="multipart/form-data" className="max-w-3xl">
      {state.error ? <Reveal on={state}><ErrorBox>{state.error}</ErrorBox></Reveal> : null}
      <ErrorSummary errors={fe} />
      {state.done ? <DoneBox>{state.done}</DoneBox> : null}

      <Field label="Name" name="name" required maxLength={120} defaultValue={v("name")} error={fe.name} />
      <Select label="Category" name="categoryId" required defaultValue={v("categoryId")} error={fe.categoryId}>
        <option value="">Choose a category</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}{c.status === "visible" ? "" : ` (${c.status})`}</option>
        ))}
      </Select>
      <Field label="Short line" name="shortLine" maxLength={200} hint="One line shown on the product card." defaultValue={v("shortLine")} error={fe.shortLine} />
      <TextArea label="Description" name="description" maxLength={4000} defaultValue={v("description")} error={fe.description} />
      <TextArea label="Ingredients" name="ingredients" maxLength={2000} defaultValue={v("ingredients")} error={fe.ingredients} />
      <TextArea label="Allergens" name="allergens" maxLength={1000} defaultValue={v("allergens")} error={fe.allergens} />
      <Field label="Shelf life" name="shelfLife" maxLength={300} defaultValue={v("shelfLife")} error={fe.shelfLife} />
      <TextArea label="Storage" name="storage" maxLength={1000} defaultValue={v("storage")} error={fe.storage} />
      <Select label="Spice level" name="spiceLevel" defaultValue={v("spiceLevel", "0")} error={fe.spiceLevel}>
        <option value="0">0, not spicy</option>
        <option value="1">1, mild</option>
        <option value="2">2, medium</option>
        <option value="3">3, hot</option>
      </Select>

      <fieldset className="mt-8 border-t border-rule pt-6">
        <legend className="text-h3">Photo</legend>
        {product?.photoUrl ? (
          <div className="mt-3 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.photoUrl} alt="Current product photo" className="size-24 rounded-lg object-cover" />
            <label className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" name="removePhoto" value="1" className="size-5" /> Remove this photo
            </label>
          </div>
        ) : null}
        <div className="mt-3">
          <label htmlFor="f-photo" className="mb-1.5 block font-medium">{product?.photoUrl ? "Replace photo" : "Upload a photo"}</label>
          <input id="f-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="f-photo-hint" className="block min-h-11 w-full" />
          <p id="f-photo-hint" className="mt-2 text-small text-muted">
            JPEG, PNG or WebP, up to 4 MB.{uploadReady ? "" : " Photo upload is not set up on this server yet, so a photo will be refused."}
          </p>
          {fe.photo ? <p className="mt-2 text-small font-medium text-[#7D1710]">{fe.photo}</p> : null}
        </div>
      </fieldset>

      <fieldset className="mt-8 border-t border-rule pt-6">
        <legend className="text-h3">Sizes</legend>
        <p className="mt-2 text-small text-muted">Price is in rupees. A size that is not on sale is hidden from the store but stays in old orders.</p>
        {sizeErrors.length ? (
          <ul role="alert" className="mt-3 list-disc pl-5 font-medium text-[#7D1710]">
            {sizeErrors.map(([k, m]) => <li key={k}>{m}</li>)}
          </ul>
        ) : null}
        <ul className="mt-3 flex flex-col gap-4">
          {rows.map((r, i) => (
            <li key={i} className="rounded-xl border border-rule p-4">
              <input type="hidden" name="sizeId" value={r.id} />
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor={`sl-${i}`} className="mb-1 block text-small font-medium">Label</label>
                  <input id={`sl-${i}`} name="sizeLabel" value={r.label} onChange={(e) => set(i, { label: e.target.value })} maxLength={40} placeholder="300 g" className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3 py-2" />
                </div>
                <div>
                  <label htmlFor={`sg-${i}`} className="mb-1 block text-small font-medium">Grams</label>
                  <input id={`sg-${i}`} name="sizeGrams" inputMode="numeric" value={r.grams} onChange={(e) => set(i, { grams: e.target.value })} className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3 py-2" />
                </div>
                <div>
                  <label htmlFor={`sp-${i}`} className="mb-1 block text-small font-medium">Price (₹)</label>
                  <input id={`sp-${i}`} name="sizePrice" inputMode="decimal" value={r.price} onChange={(e) => set(i, { price: e.target.value })} className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3 py-2" />
                </div>
                <div>
                  <label htmlFor={`ss-${i}`} className="mb-1 block text-small font-medium">Stock</label>
                  <input id={`ss-${i}`} name="sizeStock" inputMode="numeric" value={r.stock} onChange={(e) => set(i, { stock: e.target.value })} className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3 py-2" />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="sizeActive" value={i} checked={r.active} onChange={(e) => set(i, { active: e.target.checked })} className="size-5" /> On sale
                </label>
                {r.id ? null : (
                  <button type="button" onClick={() => setRows((x) => x.filter((_, k) => k !== i))} className="min-h-11 min-w-11 underline underline-offset-4">Remove row</button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setRows((x) => [...x, blank()])} disabled={rows.length >= 12} className="mt-4 inline-flex min-h-11 items-center rounded-pill border-[1.5px] border-plum px-6 font-semibold disabled:opacity-60">Add a size</button>
      </fieldset>

      <button type="submit" disabled={pending} className={`${primaryButton} mt-8`}>{pending ? "Saving…" : "Save product"}</button>
    </form>
  );
}
