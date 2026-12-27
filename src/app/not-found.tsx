import type { Metadata } from "next";
import Link from "next/link";
import { PillLink } from "@/components/info/links";
import { connection } from "next/server";
import { listNavCategories } from "@/server/catalog";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default async function NotFound() {
  await connection();
  const categories = await listNavCategories();
  return (
    <div className="mx-auto max-w-2xl px-gutter py-16 lg:py-24">
      <h1 className="text-[length:var(--text-h1)] leading-[1.05] lg:text-[length:var(--text-h2-lg)]">
        We can’t find that page
      </h1>
      <p className="mt-3.5 text-lead">The link may be old, or the product may have sold out for the season.</p>
      <p className="mt-7">
        <PillLink href="/shop">Shop everything</PillLink>
      </p>
      <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/shop/${c.slug}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Go to the home page
        </Link>
      </p>
    </div>
  );
}
