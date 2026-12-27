"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getCartCount, SESSION_EVENT, setCartCount, subscribeCart } from "./session-events";
import { useLoggedIn } from "./use-logged-in";

let inflight: Promise<number | null> | null = null;
/** One request at a time, shared by the header and the mobile menu, which both use this hook. */
function fetchCount(): Promise<number | null> {
  inflight ??= fetch("/api/cart/count", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { count?: number } | null) => (typeof d?.count === "number" ? d.count : null))
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/**
 * The number on the header's cart link. Pages stay static: the number is fetched in the browser from /api/cart/count
 * after a page change or a login, and cart actions push the new number straight in. Logged out shows nothing.
 */
export function useCartCount(): number {
  const loggedIn = useLoggedIn();
  const pathname = usePathname();
  const shown = useSyncExternalStore(subscribeCart, getCartCount, () => null);
  useEffect(() => {
    if (!loggedIn) {
      setCartCount(null);
      return;
    }
    let live = true;
    const load = () => void fetchCount().then((n) => live && n !== null && setCartCount(n));
    // The cart page and cart actions already know the number; asking again there would be a second, older answer.
    if (pathname !== "/cart") void load();
    window.addEventListener(SESSION_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(SESSION_EVENT, load);
    };
  }, [loggedIn, pathname]);
  return loggedIn ? (shown ?? 0) : 0;
}
