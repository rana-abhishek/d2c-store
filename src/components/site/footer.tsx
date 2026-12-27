import Link from "next/link";
import { buildFooterColumns, type NavCategory } from "./nav";

export function SiteFooter({ categories }: { categories: NavCategory[] }) {
  return (
    <footer className="mt-24 border-t border-rule px-gutter py-11 lg:px-gutter-lg lg:py-16">
      <div className="grid grid-cols-2 gap-10 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 lg:col-span-1">
          <p className="font-display text-4xl">Kairi Lane</p>
          <p className="mt-2 max-w-72">Pickles, chutneys, spices and snacks, made in small batches.</p>
        </div>
        {buildFooterColumns(categories).map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-sans text-base font-semibold">{col.title}</h2>
            <ul className="mt-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} prefetch={false} className="inline-flex min-h-11 min-w-11 items-center hover:underline">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
