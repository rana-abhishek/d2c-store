"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { checkoutAction } from "@/app/checkout/actions";
import { track } from "@/lib/analytics/track";
import { ErrorBox, ErrorSummary, Field } from "@/components/account/field";
import { formatPaise } from "@/lib/money";
import { METHOD_LABELS, PAYMENT_METHODS, TEST_BANKS, TEST_CARD, TEST_UPI, type PaymentMethod } from "@/server/payment";
import { FillButton } from "./fill-button";
import { PayButton } from "./pay-button";
import type { CheckoutState } from "./state";

export type AddressChoice = { id: string; lines: string[]; arrives: string | null; problem: string | null };

const box = "mt-4 rounded-xl border-[1.5px] border-saffron bg-[#FDF0CF] px-5 py-4";
const radio = "peer size-6 accent-plum";
const row = "grid grid-cols-[auto_1fr] items-center gap-x-3 border-b border-rule py-1";
const choose = "flex min-h-11 items-center font-semibold";

function TestValue({ value, note, method, fields }: { value: string; note: string; method: string; fields: Record<string, string> }) {
  return (
    <li className="mt-3 flex items-center justify-between gap-3 border-t border-[#EBCB84] pt-3">
      <span>
        <b className="font-semibold">{value}</b>
        <br />
        {note}
      </span>
      <FillButton method={method} fields={fields} label={`Fill in ${value}`} />
    </li>
  );
}

function futureExpiry() {
  return `12 / ${String((new Date().getFullYear() + 4) % 100).padStart(2, "0")}`;
}

export function CheckoutForm({
  token, addresses, defaultAddressId, totalPaise, summary,
}: { token: string; addresses: AddressChoice[]; defaultAddressId: string; totalPaise: number; summary: ReactNode }) {
  const [state, action] = useActionState<CheckoutState, FormData>(checkoutAction, { token });
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const addressId = v.addressId || defaultAddressId;
  const method: PaymentMethod = v.method ?? "upi";
  const pay = `${state.declined ? "Try again, pay" : "Pay"} ${formatPaise(totalPaise)}`;
  const alertRef = useRef<HTMLDivElement>(null);
  // After a submit that came back with a problem, move focus to the message so it is read and keyboard users start there.
  useEffect(() => {
    if (state.declined) track("payment_declined", { method: state.values?.method ?? "upi" });
    if (state.error || state.declined || Object.keys(state.fieldErrors ?? {}).length) alertRef.current?.focus();
  }, [state]);
  const nv = (k: string) => (addressId === "new" ? v[k] : undefined);

  return (
    <form action={action} noValidate className="mt-6 grid items-start gap-8 lg:mt-10 lg:grid-cols-[1fr_26.25rem] lg:gap-[4.5rem]">
      <input type="hidden" name="checkoutToken" value={state.token} />
      <div>
        <div ref={alertRef} tabIndex={-1} className="outline-none">
        {state.declined ? (
          <ErrorBox title="Payment declined">You have not been charged and your cart is safe. Try again or choose another way to pay.</ErrorBox>
        ) : null}
        {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
        <ErrorSummary errors={e} />
        </div>

        <fieldset className="mt-6">
          <legend className="text-h3">Delivery address</legend>
          {addresses.map((a) => (
            <div key={a.id} className={row}>
              <input type="radio" id={`addr-${a.id}`} name="addressId" value={a.id} defaultChecked={addressId === a.id} className={radio} />
              <label htmlFor={`addr-${a.id}`} className="block min-h-11 py-2">
                {a.lines.map((l, i) => (
                  <span key={i} className={i === 0 ? "block font-semibold" : "block"}>
                    {l}
                  </span>
                ))}
                {a.problem ? <span className="block font-medium text-[#7D1710]">{a.problem}</span> : a.arrives ? <span className="block text-muted">Arrives by {a.arrives}</span> : null}
              </label>
            </div>
          ))}
          <div className={row}>
            <input type="radio" id="addr-new" name="addressId" value="new" defaultChecked={addressId === "new"} className={radio} />
            <label htmlFor="addr-new" className={choose}>
              {addresses.length ? "Use a new address" : "Enter a delivery address"}
            </label>
            <div className="col-span-2 hidden pb-4 peer-checked:block">
              <Field label="Full name" name="recipient" autoComplete="name" maxLength={80} defaultValue={nv("recipient")} error={e.recipient} />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={nv("phone")} error={e.phone} />
              <Field label="Address line 1" name="line1" autoComplete="address-line1" maxLength={120} defaultValue={nv("line1")} error={e.line1} />
              <Field label="Address line 2 (optional)" name="line2" autoComplete="address-line2" maxLength={120} defaultValue={nv("line2")} error={e.line2} />
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="PIN code" name="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} defaultValue={nv("pin")} error={e.pin} />
                <Field label="City" name="city" autoComplete="address-level2" maxLength={60} defaultValue={nv("city")} error={e.city} />
              </div>
              <Field label="State" name="state" autoComplete="address-level1" maxLength={60} defaultValue={nv("state")} error={e.state} />
              <label className="mt-5 flex min-h-11 items-center gap-3">
                <input type="checkbox" name="save" defaultChecked={v.save === "on"} className="size-6 accent-plum" />
                Save this address to my account
              </label>
            </div>
          </div>
        </fieldset>

        <fieldset className="mt-10">
          <legend className="text-h3">Payment</legend>
          <div className={box}>
            <p className="text-[1.1875rem] font-semibold">Demo payment: use one of these test values</p>
            <p>No money moves. Never enter a real card or UPI ID. Any other value will be refused.</p>
            <ul>
              <TestValue value={TEST_UPI.success} note="UPI: payment goes through" method="upi" fields={{ upiId: TEST_UPI.success }} />
              <TestValue value={TEST_UPI.fail} note="UPI: payment is declined" method="upi" fields={{ upiId: TEST_UPI.fail }} />
              <TestValue value={TEST_CARD.success} note="Card: payment goes through (any future expiry, any 3 digit CVV)" method="card" fields={{ cardNumber: TEST_CARD.success, expiry: futureExpiry(), cvv: "123" }} />
              <TestValue value={TEST_CARD.fail} note="Card: payment is declined" method="card" fields={{ cardNumber: TEST_CARD.fail, expiry: futureExpiry(), cvv: "123" }} />
              <TestValue value="Demo Bank (succeeds)" note="Netbanking: payment goes through" method="netbanking" fields={{ bank: "demo-ok" }} />
              <TestValue value="Demo Bank (declines)" note="Netbanking: payment is declined" method="netbanking" fields={{ bank: "demo-fail" }} />
            </ul>
          </div>
          {e.method ? <p className="mt-2 font-medium text-[#7D1710]">{e.method}</p> : null}
          <div className="mt-3">
            {PAYMENT_METHODS.map((m) => (
              <div key={m} className={row}>
                <input type="radio" id={`pm-${m}`} name="method" value={m} defaultChecked={method === m} className={radio} />
                <label htmlFor={`pm-${m}`} className={choose}>
                  {METHOD_LABELS[m]}
                </label>
                <div className="col-span-2 hidden pb-4 peer-checked:block">
                  {m === "upi" ? (
                    <>
                      <Field label="UPI ID" name="upiId" autoComplete="off" spellCheck={false} maxLength={100} error={e.upiId} />
                    </>
                  ) : null}
                  {m === "card" ? (
                    <>
                      <Field label="Card number" name="cardNumber" inputMode="numeric" autoComplete="off" maxLength={23} error={e.cardNumber} />
                      <div className="grid gap-x-4 sm:grid-cols-2">
                        <Field label="Expiry (MM / YY)" name="expiry" autoComplete="off" maxLength={7} error={e.expiry} />
                        <Field label="CVV" name="cvv" inputMode="numeric" autoComplete="off" maxLength={3} error={e.cvv} />
                      </div>
                    </>
                  ) : null}
                  {m === "netbanking" ? (
                    <div className="mt-5">
                      <label htmlFor="f-bank" className="mb-1.5 block font-medium">
                        Bank
                      </label>
                      <select
                        id="f-bank"
                        name="bank"
                        defaultValue={v.bank ?? ""}
                        aria-invalid={e.bank ? true : undefined}
                        aria-describedby={e.bank ? "f-bank-error" : undefined}
                        className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5"
                      >
                        <option value="">Choose a bank</option>
                        {TEST_BANKS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                      {e.bank ? (
                        <p id="f-bank-error" className="mt-2 text-small font-medium text-[#7D1710]">
                          {e.bank}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {m === "cod" ? <p className="mt-3">Pay in cash when your order arrives. In this demo it always goes through.</p> : null}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <div className="rounded-[0.875rem] bg-blush p-6 lg:p-[1.875rem]">
          {summary}
          <PayButton label={pay} />
        </div>
      </div>
    </form>
  );
}
