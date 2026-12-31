import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { secret } from "./session";
import { cleanNext } from "./next-path";
import { checkEmail, checkName, cleanEmail, cleanText, NAME_MAX } from "./validate";

/**
 * "Continue with Google" through Supabase Auth, used only for the Google step. Plain server-side `fetch`: no Supabase
 * client, no browser key. The app keeps its own `kl_session`. Supabase tokens are never stored and the Supabase
 * session is revoked right after the code exchange. The signed cookie holds the PKCE verifier, so only the browser that
 * started the flow can finish it (Supabase keeps its own state with Google; its redirect list is not tested with extra query strings).
 */
export const GOOGLE_COOKIE = "kl_google";
const COOKIE_SECONDS = 10 * 60;

const baseUrl = () => (process.env.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const apiKey = () => (process.env.SUPABASE_PUBLISHABLE_KEY ?? "").trim();

/** False without both env names: the button is then not shown anywhere and the routes answer 404. */
export function googleEnabled(): boolean {
  return /^https?:\/\//.test(baseUrl()) && apiKey().length > 0;
}

export type Pending = { sizeId: string; qty: number };
export type GoogleCookie = { verifier: string; next: string; add: Pending | null; exp: number };

const sig = (payload: string) => createHmac("sha256", secret()).update(`google-flow:${payload}`).digest("base64url");

export function sealCookie(c: GoogleCookie): string {
  const payload = Buffer.from(JSON.stringify(c)).toString("base64url");
  return `${payload}.${sig(payload)}`;
}

/** The cookie content, or null when missing, tampered with, malformed or older than 10 minutes. */
export function openCookie(raw: string | undefined, now = Date.now()): GoogleCookie | null {
  if (!raw || raw.length > 2000) return null;
  const [payload, mac, extra] = raw.split(".");
  if (!payload || !mac || extra !== undefined) return null;
  const want = Buffer.from(sig(payload));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const c = JSON.parse(Buffer.from(payload, "base64url").toString()) as GoogleCookie;
    if (typeof c.verifier !== "string" || typeof c.exp !== "number" || c.exp < now) return null;
    return { ...c, next: cleanNext(c.next), add: parsePending(c.add) };
  } catch {
    return null;
  }
}

/** Only a plain size id and a quantity of 1 to 10 are carried. `addToCart` checks stock and price again. */
export function parsePending(v: unknown): Pending | null {
  const o = v as { sizeId?: unknown; qty?: unknown } | null;
  if (!o || typeof o.sizeId !== "string" || o.sizeId.length > 64) return null;
  const qty = Math.trunc(Number(o.qty));
  return Number.isFinite(qty) && qty >= 1 && qty <= 10 ? { sizeId: o.sizeId, qty } : null;
}

export function newFlow(next: string, add: Pending | null, now = Date.now()) {
  const verifier = randomBytes(48).toString("base64url");
  const cookie: GoogleCookie = { verifier, next: cleanNext(next), add, exp: now + COOKIE_SECONDS * 1000 };
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { cookie, challenge, maxAge: COOKIE_SECONDS };
}

export function authorizeUrl(origin: string, challenge: string): string {
  const u = new URL(`${baseUrl()}/auth/v1/authorize`);
  u.searchParams.set("provider", "google");
  u.searchParams.set("redirect_to", `${origin}/auth/google/callback`);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "s256");
  return u.toString();
}

export type GoogleProfile = { email: string; name: string };

type SupabaseUser = {
  email?: string;
  email_confirmed_at?: string | null;
  app_metadata?: { provider?: string };
  user_metadata?: { email_verified?: boolean; full_name?: string; name?: string };
  identities?: { provider?: string; identity_data?: { email_verified?: boolean } }[];
};

/** Accepts only a user with a Google identity and an email that both Supabase and Google say is verified. */
export function profileFromUser(user: SupabaseUser | undefined): GoogleProfile | null {
  if (!user?.email_confirmed_at) return null;
  const google = user.identities?.find((i) => i.provider === "google");
  if (!google) return null;
  const verified = google.identity_data?.email_verified ?? user.user_metadata?.email_verified;
  if (verified !== true) return null;
  const email = cleanEmail(user.email);
  if (checkEmail(email)) return null;
  const given = cleanText(user.user_metadata?.full_name ?? user.user_metadata?.name);
  const fallback = cleanText(email.split("@")[0]).slice(0, NAME_MAX) || "Shopper";
  return { email, name: given && !checkName(given) ? given : fallback };
}

const headers = (extra: Record<string, string> = {}) => ({ apikey: apiKey(), "content-type": "application/json", ...extra });

/** Swaps the one-time code and our verifier for the user, then signs the Supabase session out. Null on any failure. */
export async function exchangeCode(code: string, verifier: string): Promise<GoogleProfile | null> {
  if (!googleEnabled() || !code || code.length > 2000) return null;
  try {
    const res = await fetch(`${baseUrl()}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { access_token?: string; user?: SupabaseUser };
    if (body.access_token) {
      // Best effort: we never keep Supabase tokens, so end that session at once.
      await fetch(`${baseUrl()}/auth/v1/logout?scope=global`, {
        method: "POST",
        headers: headers({ authorization: `Bearer ${body.access_token}` }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      }).catch(() => {});
    }
    return profileFromUser(body.user);
  } catch {
    return null;
  }
}
