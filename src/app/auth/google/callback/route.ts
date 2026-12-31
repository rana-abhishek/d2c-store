import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, GOOGLE_COOKIE, googleEnabled, openCookie } from "@/server/auth/google";
import { startSession } from "@/server/auth/session";
import { linkGoogleShopper } from "@/server/auth/shoppers";
import { addToCart } from "@/server/cart";

export const dynamic = "force-dynamic";

/** Adds `added=1` to a path that may already have a query or a hash. */
function withAdded(next: string): string {
  const [path, hash] = next.split("#");
  return `${path}${path!.includes("?") ? "&" : "?"}added=1${hash ? `#${hash}` : ""}`;
}

export async function GET(request: NextRequest) {
  if (!googleEnabled()) return new NextResponse("Not found", { status: 404 });
  const origin = request.nextUrl.origin;
  const fail = () => NextResponse.redirect(`${origin}/login?error=google`, 303);
  const jar = await cookies();
  const flow = openCookie(jar.get(GOOGLE_COOKIE)?.value);
  // One try only: the cookie is gone whatever happens next.
  jar.delete({ name: GOOGLE_COOKIE, path: "/auth/google" });
  const code = request.nextUrl.searchParams.get("code");
  if (!flow || !code) return fail();

  const profile = await exchangeCode(code, flow.verifier);
  if (!profile) return fail();
  const linked = await linkGoogleShopper(profile);
  if (!linked.ok) return fail();

  await startSession(linked.shopperId);
  if (!flow.add) return NextResponse.redirect(`${origin}${flow.next}`, 303);
  // The server checks stock and price again; a failed add still leaves the shopper signed in.
  const added = await addToCart(linked.shopperId, flow.add.sizeId, String(flow.add.qty));
  return NextResponse.redirect(`${origin}${added.ok ? withAdded(flow.next) : flow.next}`, 303);
}
