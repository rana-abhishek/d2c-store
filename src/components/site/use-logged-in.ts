"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { SESSION_EVENT } from "./session-events";

const subscribe = (cb: () => void) => {
  window.addEventListener(SESSION_EVENT, cb);
  return () => window.removeEventListener(SESSION_EVENT, cb);
};

/**
 * Reads the `kl_in` hint cookie (set at login, cleared at logout; it holds no secret) so the header can say "Log in"
 * or "Account" without the pages reading the session cookie, which would make every page dynamic.
 * The server and the first client render say "logged out", then it corrects itself. Changing page re-reads it,
 * which is how login and logout show up; the login panel at "Add to cart" announces itself with SESSION_EVENT.
 * The hint is only a label: every protected page checks the real session.
 */
export function useLoggedIn(): boolean {
  usePathname();
  return useSyncExternalStore(
    subscribe,
    () => document.cookie.split("; ").some((c) => c === "kl_in=1"),
    () => false,
  );
}
