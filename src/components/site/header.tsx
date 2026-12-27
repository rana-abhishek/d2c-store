"use client";

import Link from "next/link";
import { Icon } from "./icons";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { buildMainNav, type NavCategory } from "./nav";
import { useCartCount } from "./use-cart-count";
import { useLoggedIn } from "./use-logged-in";

function AccountLink({ className }: { className: string }) {
  const label = useLoggedIn() ? "Account" : "Log in";
  return (
    <Link href={label === "Account" ? "/account" : "/login"} prefetch={false} className={className} aria-label={label}>
      <Icon name="account" />
      <span className="hidden xl:inline" aria-hidden="true">
        {label}
      </span>
    </Link>
  );
}

function CartLink({ className }: { className: string }) {
  const count = useCartCount();
  return (
    <Link href="/cart" prefetch={false} className={`${className} relative`} aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}>
      <Icon name="cart" />
      {count > 0 ? (
        <span aria-hidden="true" className="absolute right-0 top-0.5 grid min-w-5 place-items-center rounded-full bg-saffron px-1 text-[0.75rem] font-semibold leading-5 text-plum">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

/** `dark` is for sitting on top of the dark home hero (white text, transparent background). */
export function SiteHeader({ variant = "light", categories }: { variant?: "light" | "dark"; categories: NavCategory[] }) {
  // Dark: the bar floats over the hero. Negative margin equals the bar height (44px target + padding) so the hero starts at the top.
  const tone = variant === "dark" ? "relative z-10 -mb-[68px] text-white lg:-mb-[92px]" : "text-plum";
  const iconLink = "flex min-h-11 min-w-11 items-center justify-center gap-2 hover:underline underline-offset-4";
  return (
    <header className={`flex items-center gap-8 px-gutter py-3 lg:px-gutter-lg lg:py-6 xl:gap-12 ${tone}`}>
      <Logo />
      <nav aria-label="Main" className="hidden xl:block">
        <ul className="flex gap-8">
          {buildMainNav(categories).map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={false} className="inline-flex min-h-11 items-center hover:underline underline-offset-4">
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ml-auto flex items-center gap-5 xl:gap-6">
        <form action="/search" method="get" role="search" aria-label="Site search" className="hidden items-center gap-2 xl:flex">
          <label htmlFor="header-search" className="sr-only">
            Search products
          </label>
          <input
            id="header-search"
            name="q"
            type="search"
            placeholder="Search"
            className="min-h-11 w-40 border-b border-current bg-transparent px-1 placeholder:text-current placeholder:opacity-75"
          />
          <button type="submit" aria-label="Search" className="grid size-11 place-items-center">
            <Icon name="search" />
          </button>
        </form>
        <AccountLink className={iconLink} />
        <CartLink className={iconLink} />
        <MobileMenu categories={categories} />
      </div>
    </header>
  );
}
