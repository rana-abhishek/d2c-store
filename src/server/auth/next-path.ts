/** Where to go after login when nothing safe was asked for. */
export const DEFAULT_NEXT = "/account";

/**
 * `next` may only be a path on this site: one leading `/`, then not `/` or `\` (both can mean another host),
 * and no backslashes or control characters anywhere. Anything else becomes the fallback.
 */
export function cleanNext(raw: unknown, fallback: string = DEFAULT_NEXT): string {
  if (typeof raw !== "string" || raw.length > 500) return fallback;
  if (raw[0] !== "/" || raw[1] === "/" || raw[1] === "\\") return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;
  return raw;
}
