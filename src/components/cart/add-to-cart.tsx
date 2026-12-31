"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { addToCartAction } from "@/app/cart/actions";
import { track } from "@/lib/analytics/track";
import { announceLogin, setCartCount } from "@/components/site/session-events";
import { useLoggedIn } from "@/components/site/use-logged-in";
import { LoginPanel, type PanelItem } from "./login-panel";
import { idleAdd, type AddState } from "./state";

const noSubscribe = () => () => {};
/** "1" once the page is running JavaScript, "0" in the server HTML. Tells the action which kind of visitor it has. */
const useJs = () => useSyncExternalStore(noSubscribe, () => "1", () => "0");

type Props = {
  sizeId: string;
  productName: string;
  sizeLabel: string;
  pricePaise: number;
  packArt: string;
  /** Most that can go in at once: the lower of 10 and the stock. */
  maxQty: number;
  /** Where to come back to after logging in without JavaScript. */
  next: string;
  variant: "page" | "card";
  /** Show "Continue with Google" in the login panel. */
  google?: boolean;
};

/**
 * "Add to cart". Sends only a size id and a quantity. Logged-out visitors get the login panel; the page checks the
 * `kl_in` hint to decide, and the server checks the real session, so a stale hint just opens the panel too.
 * Without JavaScript it is a form: logged in adds the item, logged out goes to /login?next=… .
 */
export function AddToCart({ sizeId, productName, sizeLabel, pricePaise, packArt, maxQty, next, variant, google }: Props) {
  const loggedIn = useLoggedIn();
  const js = useJs();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [qty, setQty] = useState(1);
  // The server action itself (not a wrapper) so the form still posts without JavaScript.
  const [serverState, action, pending] = useActionState(addToCartAction, idleAdd);
  // Result of the panel's own add, only shown until the next server action answers.
  const [panel, setPanel] = useState<{ r: AddState; after: AddState } | null>(null);
  const [dismissed, setDismissed] = useState<AddState | null>(null);
  const open = manualOpen || (serverState.status === "login" && dismissed !== serverState);
  const shown = panel && panel.after === serverState ? panel.r : serverState;
  useEffect(() => {
    if (serverState.count !== undefined) setCartCount(serverState.count);
  }, [serverState]);
  const quantity = Math.min(Math.max(1, qty), maxQty);
  useEffect(() => {
    if (serverState.status === "added") track("added_to_cart", { product: productName, size: sizeLabel, quantity });
    // Only when the server answers; a later quantity change must not send it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverState]);

  const close = () => {
    setManualOpen(false);
    setDismissed(serverState);
    buttonRef.current?.focus();
  };
  const added = (r: AddState) => {
    setPanel({ r, after: serverState });
    if (r.status === "added") track("added_to_cart", { product: productName, size: sizeLabel, quantity });
    if (r.count !== undefined) setCartCount(r.count);
    announceLogin();
    close();
  };
  const item: PanelItem = { sizeId, qty: quantity, productName, sizeLabel, pricePaise, packArt, next };
  const step = "grid size-11 place-items-center text-[1.375rem] leading-none disabled:opacity-40";

  return (
    <>
    <form
      action={action}
      onSubmit={(e) => {
        if (!loggedIn) {
          e.preventDefault();
          setManualOpen(true);
        }
      }}
    >
      <input type="hidden" name="sizeId" value={sizeId} />
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="js" value={js} />
      {variant === "page" ? (
        <div className="mb-4 flex items-center gap-4">
          <label htmlFor="add-qty" className="font-semibold">
            Quantity
          </label>
          <div className="inline-flex items-center rounded-pill border-[1.5px] border-plum">
            <button type="button" className={step} aria-label="Fewer" disabled={quantity <= 1} onClick={() => setQty(quantity - 1)}>
              <span aria-hidden="true">−</span>
            </button>
            <input
              id="add-qty"
              name="qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxQty}
              value={quantity}
              onChange={(e) => setQty(Number(e.target.value) || 1)}
              className="h-11 w-12 bg-transparent text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button type="button" className={step} aria-label="More" disabled={quantity >= maxQty} onClick={() => setQty(quantity + 1)}>
              <span aria-hidden="true">+</span>
            </button>
          </div>
        </div>
      ) : (
        <input type="hidden" name="qty" value="1" />
      )}
      <button
        ref={buttonRef}
        type="submit"
        disabled={pending}
        aria-haspopup={loggedIn ? undefined : "dialog"}
        aria-label={variant === "card" ? `Add to cart, ${productName}` : undefined}
        className={
          variant === "page"
            ? "flex min-h-12 w-full items-center justify-center rounded-pill bg-saffron px-8 font-semibold text-plum disabled:opacity-60"
            : "flex min-h-11 w-full items-center justify-center rounded-pill border-[1.5px] border-plum px-3 font-semibold hover:bg-plum hover:text-white disabled:opacity-60"
        }
      >
        {pending ? "Adding…" : "Add to cart"}
      </button>
      <p role="status" aria-live="polite" className={shown.status === "idle" || !shown.message ? "sr-only" : variant === "page" ? "mt-3 rounded-lg bg-blush px-5 py-4 text-small" : "mt-2 text-small"}>
        {shown.status !== "login" ? shown.message : null}
        {shown.status === "added" ? (
          <>
            {" "}
            <Link href="/cart" prefetch={false} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              View cart
            </Link>
          </>
        ) : null}
      </p>
    </form>
    {/* Outside the form: a form cannot sit inside another form. */}
    {open ? <LoginPanel item={item} onClose={close} onAdded={added} google={google} /> : null}
    </>
  );
}
