"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import type { NavCategory } from "./nav";
import { useCartCount } from "./use-cart-count";
import { useLoggedIn } from "./use-logged-in";

const rowLink = "block border-b border-rule px-gutter py-[1.125rem] font-display text-[1.75rem] leading-tight";

const extraLinks = [
  { name: "Find an order", href: "/find-order" },
  { name: "Our kitchen", href: "/our-kitchen" },
  { name: "Contact", href: "/contact" },
];

export function MobileMenu({ categories }: { categories: NavCategory[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const loggedIn = useLoggedIn();
  const count = useCartCount();
  const links = [
    { name: count > 0 ? `Cart (${count})` : "Cart", href: "/cart" },
    loggedIn ? { name: "Account", href: "/account" } : { name: "Log in", href: "/login" },
    ...extraLinks,
  ];

  // <dialog>.showModal() traps focus, makes the page inert, handles Escape and restores focus.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // The menu is for narrow screens only; close it if the window grows past that.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 80rem)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-controls="site-menu"
        className="grid size-11 place-items-center xl:hidden"
      >
        <Icon name="menu" />
      </button>
      <dialog
        ref={dialogRef}
        id="site-menu"
        aria-label="Menu"
        onClose={close}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-plum"
      >
        <div className="flex h-full flex-col overflow-y-auto">
          <div className="flex items-center justify-between border-b border-rule px-gutter py-3">
            <span className="font-display text-[1.6875rem]">Kairi Lane</span>
            <button type="button" onClick={close} className="flex min-h-11 items-center gap-2 font-semibold">
              <Icon name="close" />
              Close
            </button>
          </div>
          <nav aria-label="Main">
            <ul>
              <li>
                <Link href="/shop" onClick={close} className={rowLink}>
                  Shop
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/shop/${c.slug}`} onClick={close} className={`${rowLink} flex items-baseline justify-between`}>
                    {c.name}
                    <span lang="hi" className="text-lg text-muted">
                      {c.hindiName}
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/gift-box" prefetch={false} onClick={close} className={rowLink}>
                  Gift box
                </Link>
              </li>
            </ul>
          </nav>
          <form action="/search" method="get" role="search" aria-label="Site search" className="mx-gutter mt-5 flex border-b-2 border-plum">
            <label htmlFor="menu-search" className="sr-only">
              Search products
            </label>
            <input
              id="menu-search"
              name="q"
              type="search"
              placeholder="Search"
              className="min-h-11 flex-1 bg-transparent py-2 placeholder:text-muted focus-visible:outline-offset-4"
            />
            <button type="submit" aria-label="Search" className="grid size-11 place-items-center">
              <Icon name="search" />
            </button>
          </form>
          <ul className="py-3 text-lg">
            {links.map(({ name, href }) => (
              <li key={href}>
                <Link href={href} prefetch={false} onClick={close} className="block px-gutter py-3">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
