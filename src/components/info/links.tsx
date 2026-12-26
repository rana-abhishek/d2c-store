import Link from "next/link";

export const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-pill bg-saffron px-7 py-2.5 font-semibold text-plum";
export const textLinkClass = "font-semibold underline underline-offset-4";

export function PillLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={buttonClass}>
      {children}
    </Link>
  );
}
