import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GOOGLE_ERROR, GOOGLE_SLOW } from "@/components/account/google-button";
import { DemoAdminForm } from "@/components/account/demo-admin";
import { LoginForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { googleEnabled } from "@/server/auth/google";
import { cleanNext } from "@/server/auth/next-path";
import { getShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Log in | Kairi Lane", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const params = await searchParams;
  const raw = params.next;
  const google = googleEnabled();
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const notice = google ? (error === "google" ? GOOGLE_ERROR : error === "google-slow" ? GOOGLE_SLOW : undefined) : undefined;
  const next = cleanNext(Array.isArray(raw) ? raw[0] : raw);
  if (await getShopper()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <NarrowPage title="Log in" lead="See your orders, addresses and cart.">
      <LoginForm next={next} google={google} notice={notice} />
      <DemoAdminForm />
      <p className="mt-5">
        New here?{" "}
        <Link href={`/create-account${query}`} className="underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </NarrowPage>
  );
}
