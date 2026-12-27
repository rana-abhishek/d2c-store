/** Pure helpers that keep personal data out of analytics. No browser or PostHog code here. */

const ORDER_NUMBER = /KL-\d{6}/gi;
const EMAIL = /[^\s@/?#=&]+@[^\s@/?#=&]+\.[^\s@/?#=&]+/g;
const PHONE_LIKE = /[+(]?\d(?:[\s().-]{0,2}\d){6,}/g;

/** Removes order numbers, emails and phone-like digit runs from one string. */
export function scrubString(value: string): string {
  return value.replace(ORDER_NUMBER, "[order]").replace(EMAIL, "[email]").replace(PHONE_LIKE, "[number]");
}

function scrubValue(value: unknown): unknown {
  if (typeof value === "string") return scrubString(value);
  if (Array.isArray(value)) return value.map(scrubValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrubValue(v)]));
  return value;
}

/** Route patterns for every public page. Anything else is reported as "/not-found", never as the raw path. */
const PATTERNS = [
  "/", "/shop", "/shop/[category]", "/shop/[category]/[product]", "/gift-box", "/search", "/cart", "/checkout",
  "/checkout/placed/[orderNumber]", "/orders", "/orders/[orderNumber]", "/orders/[orderNumber]/cancel", "/find-order",
  "/login", "/create-account", "/account", "/account/addresses/new", "/account/addresses/[id]", "/account/password",
  "/account/delete", "/contact", "/delivery", "/ingredients", "/our-kitchen", "/privacy", "/returns", "/storage-guide", "/terms",
];

function matches(pattern: string, parts: string[]): boolean {
  const want = pattern.split("/").filter(Boolean);
  return want.length === parts.length && want.every((w, i) => w.startsWith("[") || w === parts[i]);
}

export function isAdminPath(path: string): boolean {
  return path === "/admin" || path.startsWith("/admin/");
}

/** "/shop/pickles/mango?x=1" becomes "/shop/[category]/[product]". Query strings and hashes are dropped. */
export function routePattern(path: string): string {
  const parts = (path.split(/[?#]/)[0] ?? "").split("/").filter(Boolean);
  // Literal matches win, so "/account/addresses/new" is not read as "/account/addresses/[id]".
  const literal = PATTERNS.find((p) => !p.includes("[") && matches(p, parts));
  return literal ?? PATTERNS.find((p) => matches(p, parts)) ?? "/not-found";
}

function pathOf(url: unknown): string {
  if (typeof url !== "string") return "/";
  try {
    return new URL(url, "http://x.invalid").pathname;
  } catch {
    return "/";
  }
}

/**
 * The safety net run on every event before it leaves the browser. Replaces the URL and path with the route pattern,
 * drops the referrer fields, and scrubs every string. Call sites must still not pass personal data in the first place.
 */
export function sanitizeProperties<T extends Record<string, unknown>>(props: T): Record<string, unknown> {
  const out = scrubValue(props) as Record<string, unknown>;
  const path = pathOf(props.$current_url ?? props.$pathname);
  if ("$current_url" in out) out.$current_url = routePattern(path);
  if ("$pathname" in out) out.$pathname = routePattern(path);
  for (const k of ["$referrer", "$initial_referrer", "$referring_domain", "$initial_referring_domain", "$initial_current_url", "$initial_pathname"]) delete out[k];
  return out;
}
