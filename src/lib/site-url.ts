const DEFAULT_SITE_URL = "https://store.abhishekrana.dev";

/** Absolute URL for a site path, e.g. for JSON-LD. Uses `SITE_URL` when set, else the production domain. */
export function absoluteUrl(path: string): string {
  const base = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
