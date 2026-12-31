import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/server/auth/client-ip";
import { authorizeUrl, GOOGLE_COOKIE, googleEnabled, newFlow, parsePending, sealCookie } from "@/server/auth/google";
import { cleanNext } from "@/server/auth/next-path";
import { rateLimit } from "@/server/auth/rate-limit";

export const dynamic = "force-dynamic";

async function start(request: NextRequest, params: { get(name: string): unknown }) {
  if (!googleEnabled()) return new NextResponse("Not found", { status: 404 });
  const origin = request.nextUrl.origin;
  const next = cleanNext(params.get("next"));
  const limit = await rateLimit(`google:ip:${await clientIp()}`, 20, 15 * 60);
  if (!limit.ok) return NextResponse.redirect(`${origin}/login?error=google-slow`, 303);
  const add = parsePending({ sizeId: params.get("sizeId"), qty: params.get("qty") });
  const flow = newFlow(next, add);
  (await cookies()).set(GOOGLE_COOKIE, sealCookie(flow.cookie), {
    path: "/auth/google",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: flow.maxAge,
  });
  return NextResponse.redirect(authorizeUrl(origin, flow.challenge), 303);
}

/** Plain link from /login and /create-account. */
export const GET = (request: NextRequest) => start(request, request.nextUrl.searchParams);

/** Plain form post from the "Add to cart" login panel, with the size id and quantity. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => new FormData());
  return start(request, form);
}
