import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { removeCodeAction } from "./actions";
import { CartCountSync } from "@/components/cart/count-sync";
import { CodeForm } from "@/components/cart/code-form";
import { BoxRow, ItemRow } from "@/components/cart/lines";
import { outlineButton, primaryButton } from "@/components/account/field";
import { PackArt } from "@/components/product/pack-art";
import { estimateDelivery, PIN_COOKIE } from "@/lib/delivery";
import { formatPaise, formatPaiseUp } from "@/lib/money";
import { listAddresses } from "@/server/auth/addresses";
import { requireShopper } from "@/server/auth/session";
import { getCart } from "@/server/cart";
import { getPinZones } from "@/server/settings";

export const metadata: Metadata = { title: "Your cart | Kairi Lane", robots: { index: false, follow: false } };

const sl = "flex justify-between gap-4 py-1.5";

export default async function CartPage() {
  const shopper = await requireShopper("/cart");
  const [cart, addresses, jar] = await Promise.all([getCart(shopper.id), listAddresses(shopper.id), cookies()]);

  if (cart.items.length === 0 && cart.boxes.length === 0) {
    return (
      <div className="px-gutter py-12 text-center lg:px-gutter-lg lg:py-24">
        <CartCountSync count={0} />
        <PackArt art="mango:jar:x:#C98A1B" className="mx-auto mb-6 h-32 w-auto" />
        <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Your cart is empty</h1>
        <p className="mt-3.5 text-lead">Raw Mango Pickle is a good place to start.</p>
        <Link href="/shop" className={`${primaryButton} mt-7`}>
          Shop everything
        </Link>
      </div>
    );
  }

  // Delivery date: the default address first, else the PIN the shopper checked on a product page.
  const pin = addresses.find((a) => a.isDefault)?.pin ?? addresses[0]?.pin ?? jar.get(PIN_COOKIE)?.value ?? "";
  const estimate = pin ? estimateDelivery(pin, await getPinZones(), new Date()) : null;

  const gap = cart.freeDeliveryGapPaise;
  const progress = cart.freeDeliveryMinPaise > 0 ? Math.min(100, Math.round(((cart.subtotalPaise - cart.discountPaise) / cart.freeDeliveryMinPaise) * 100)) : 100;
  const counted = cart.items.some((i) => i.available) || cart.boxes.some((b) => b.available);

  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <CartCountSync count={cart.count} />
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Your cart</h1>
      <div className="mt-6 grid items-start gap-8 lg:mt-10 lg:grid-cols-[1fr_26.25rem] lg:gap-[4.5rem]">
        <section aria-labelledby="cart-items-h">
          <h2 id="cart-items-h" className="sr-only">
            Items in your cart
          </h2>
          <ul className="border-b border-rule">
            {cart.items.map((i) => (
              <ItemRow key={i.lineId} item={i} />
            ))}
            {cart.boxes.map((b) => (
              <BoxRow key={b.lineId} box={b} />
            ))}
          </ul>
        </section>
        <div>
          {counted ? (
            <div>
              <p className="font-semibold">{gap > 0 ? `Add ${formatPaiseUp(gap)} more for free delivery` : "You get free delivery"}</p>
              <div
                role="progressbar"
                aria-label="Progress towards free delivery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-valuetext={gap > 0 ? `${formatPaiseUp(gap)} to go` : "Free delivery unlocked"}
                className="mb-6 mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#E8D5DC]"
              >
                <div className="h-full bg-saffron" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
          <div className="rounded-[0.875rem] bg-blush p-6 lg:p-[1.875rem]">
            <h2 className="mb-3.5 text-h3">Order summary</h2>
            <dl>
              {cart.items.filter((i) => i.available).map((i) => (
                <div key={i.lineId} className={sl}>
                  <dt>
                    {i.productName}, {i.sizeLabel}
                    {i.qty > 1 ? ` × ${i.qty}` : ""}
                  </dt>
                  <dd>{formatPaise(i.linePaise)}</dd>
                </div>
              ))}
              {cart.boxes.filter((b) => b.available).map((b) => (
                <div key={b.lineId} className={sl}>
                  <dt>{b.label}</dt>
                  <dd>{formatPaise(b.linePaise)}</dd>
                </div>
              ))}
              {cart.codeApplied ? (
                <div className={sl}>
                  <dt>Code {cart.code}</dt>
                  <dd>−{formatPaise(cart.discountPaise)}</dd>
                </div>
              ) : null}
              <div className={sl}>
                <dt>Delivery</dt>
                <dd>{cart.deliveryPaise === 0 ? "Free" : formatPaise(cart.deliveryPaise)}</dd>
              </div>
              <div className="mt-3 flex justify-between gap-4 border-t-[1.5px] border-plum pt-4 text-[1.4375rem] font-semibold">
                <dt>Total</dt>
                <dd>{formatPaise(cart.totalPaise)}</dd>
              </div>
            </dl>
            <p className="mt-1 text-small text-muted">Includes GST</p>
            {/* Checkout arrives in stage 4: focusable but inert, with the reason in the text. */}
            <button
              type="button"
              aria-disabled="true"
              aria-describedby="checkout-note"
              className={`${primaryButton} mt-5 w-full cursor-not-allowed opacity-60`}
            >
              Go to checkout
            </button>
            <p id="checkout-note" className="mt-3 text-small">
              Checkout is not open yet, so you cannot place an order for now.
            </p>
          </div>
          {estimate?.ok ? (
            <p className="mt-5">
              Delivery to {pin} by <b className="font-semibold">{estimate.label}</b>
            </p>
          ) : (
            <p className="mt-5 text-small text-muted">
              {estimate ? estimate.error : "Check your delivery date with a PIN code on any product page."}
            </p>
          )}
          {cart.code && cart.codeApplied ? (
            <form action={removeCodeAction} className="mt-6">
              <p>
                {cart.code} applied.{" "}
                <button type="submit" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4">
                  Remove code
                </button>
              </p>
            </form>
          ) : (
            <>
              {cart.code && cart.codeProblem ? (
                <form action={removeCodeAction} role="alert" className="mt-6 rounded-xl border-[1.5px] border-[#B3261E] bg-[#FBE4DF] px-5 py-4 text-[#7D1710]">
                  <p className="font-semibold">{cart.code} is not being used.</p>
                  <p>{cart.codeProblem}</p>
                  <button type="submit" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4">
                    Remove code
                  </button>
                </form>
              ) : null}
              <CodeForm />
            </>
          )}
          <Link href="/shop" className={`${outlineButton} mt-6`}>
            Keep shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
