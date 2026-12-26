import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 whitespace-nowrap leading-none font-display text-[1.6875rem] lg:text-[2rem]">
      <svg aria-hidden="true" width="26" height="29" viewBox="0 0 34 38" className="shrink-0">
        <path
          d="M17 9C28 8 33 17 31 26 29 34 21 38 14 36 5 34 1 26 4 19 6 13 11 9.5 17 9Z"
          fill="#9BC53D"
        />
        <path d="M17 10C17 5 21 1 30 1 29 8 24 11 17 10Z" fill="#4F7A28" />
      </svg>
      Kairi Lane
    </Link>
  );
}
