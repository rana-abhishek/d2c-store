import Link from "next/link";

const helpLinks = [
  { name: "Track an order", href: "/find-order" },
  { name: "Delivery", href: "/delivery" },
  { name: "Returns", href: "/returns" },
  { name: "Storage guide", href: "/storage-guide" },
  { name: "Contact", href: "/contact" },
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
] as const;

export type Section = { heading: string; body: React.ReactNode };

/** Shared layout for the text pages: side menu on laptop, one column on phone. */
export function ProsePage({
  title,
  lead,
  current,
  sections,
}: {
  title: string;
  lead: string;
  current: string;
  sections: Section[];
}) {
  return (
    <div className="mx-auto grid max-w-[1200px] gap-10 px-gutter py-10 lg:grid-cols-[14rem_1fr] lg:gap-20 lg:px-gutter-lg lg:py-16">
      <nav aria-label="Help pages">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {helpLinks.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                prefetch={false}
                aria-current={l.href === current ? "page" : undefined}
                className="flex min-h-11 items-center rounded-lg px-3.5 aria-[current=page]:bg-blush aria-[current=page]:font-semibold"
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="max-w-[42.5rem]">
        <h1 className="text-[length:var(--text-h1)] leading-[1.05] lg:text-[length:var(--text-h2-lg)]">{title}</h1>
        <p className="mt-3.5 text-lead">{lead}</p>
        {sections.map((s) => (
          <section key={s.heading} className="[&_p]:mb-3 [&_p]:text-lg">
            <h2 className="mb-2.5 mt-11 text-[length:var(--text-h2)] leading-tight">{s.heading}</h2>
            {s.body}
          </section>
        ))}
      </article>
    </div>
  );
}
