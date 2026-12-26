import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/forms";
import { NarrowPage } from "@/components/account/narrow-page";
import { cleanNext } from "@/server/auth/next-path";
import { getShopper } from "@/server/auth/session";

export const metadata: Metadata = { title: "Log in | Kairi Lane", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const raw = (await searchParams).next;
  const next = cleanNext(Array.isArray(raw) ? raw[0] : raw);
  if (await getShopper()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <NarrowPage title="Log in" lead="See your orders, addresses and cart.">
      <LoginForm next={next} />
      <p className="mt-5">
        New here?{" "}
        <Link href={`/create-account${query}`} className="underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </NarrowPage>
  );
}
