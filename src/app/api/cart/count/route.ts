import { NextResponse } from "next/server";
import { getShopper } from "@/server/auth/session";
import { cartCount } from "@/server/cart";

/** The header's cart number. Not cached: it depends on who is asking. Logged out is 0. */
export async function GET() {
  const shopper = await getShopper();
  const count = shopper ? await cartCount(shopper.id) : 0;
  return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
