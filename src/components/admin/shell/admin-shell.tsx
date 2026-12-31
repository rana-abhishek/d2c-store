"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminLogout } from "./actions";

export type NavItem = { name: string; href: string };

/** Sidebar on laptops; on phones a top bar with a Menu button that opens the same list. */
export function AdminShell({
  items,
  me,
  children,
}: {
  items: NavItem[];
  me: { name: string; role: string };
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  const current = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
  const row = "flex min-h-11 items-center rounded-lg px-3.5 py-2";

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-3rem)] lg:grid-cols-[15rem_1fr]">
      <aside className="bg-blush px-3 py-3 lg:flex lg:flex-col lg:px-4 lg:py-7">
        <div className="flex items-center justify-between lg:block">
          <Link href="/admin" className="inline-flex min-h-11 items-center font-display text-2xl lg:flex lg:min-h-0 lg:items-start lg:px-3.5 lg:pb-5 lg:text-3xl">
            Kairi Lane
          </Link>
          <button
            ref={menuBtn}
            type="button"
            aria-expanded={open}
            aria-controls="admin-nav"
            onClick={() => setOpen((o) => !o)}
            className="min-h-11 rounded-pill border-[1.5px] border-plum px-5 font-semibold lg:hidden"
          >
            Menu
          </button>
        </div>
        <div id="admin-nav" className={`${open ? "block" : "hidden"} lg:flex lg:flex-1 lg:flex-col`}>
          <nav aria-label="Admin" className="mt-3 lg:mt-0">
            <ul className="flex flex-col gap-1">
              {items.map((i) => (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    prefetch={false}
                    aria-current={current(i.href) ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`${row} ${current(i.href) ? "bg-plum font-semibold text-white" : "hover:bg-rule"}`}
                  >
                    {i.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 border-t border-rule px-3.5 pt-4 lg:mt-auto">
            <p className="font-semibold">{me.name}</p>
            <p className="text-small text-muted">{me.role === "owner" ? "Owner" : me.role === "viewer" ? "View only. Changes are not saved." : "Admin"}</p>
            <form action={adminLogout} className="mt-2">
              <button type="submit" className="min-h-11 underline underline-offset-4">
                Log out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="px-5 py-8 lg:px-12 lg:py-10">{children}</div>
    </div>
  );
}
