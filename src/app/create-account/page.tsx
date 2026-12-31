import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateAccountForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { googleEnabled } from "@/server/auth/google";
import { cleanNext } from "@/server/auth/next-path";
import { getShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create an account | Kairi Lane", robots: { index: false, follow: false } };

export default async function CreateAccountPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const raw = (await searchParams).next;
  const next = cleanNext(Array.isArray(raw) ? raw[0] : raw);
  if (await getShopper()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <NarrowPage title="Create an account" lead="It takes a moment, and your cart stays with you on any device.">
      <CreateAccountForm next={next} google={googleEnabled()} />
      <p className="mt-5">
        Already have one?{" "}
        <Link href={`/login${query}`} className="underline underline-offset-4">
          Log in
        </Link>
      </p>
    </NarrowPage>
  );
}
