/** Tiny browser-side signals so the header can update without a page change. Holds no secrets. */
export const SESSION_EVENT = "kl:session";

let count: number | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribeCart = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
export const getCartCount = () => count;
export function setCartCount(n: number | null) {
  if (count === n) return;
  count = n;
  emit();
}

/** Tell the header that someone just logged in (the hint cookie changed without a page change). */
export const announceLogin = () => window.dispatchEvent(new Event(SESSION_EVENT));
