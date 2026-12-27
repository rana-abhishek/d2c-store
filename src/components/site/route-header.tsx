"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./header";
import type { NavCategory } from "./nav";

/** The home page has a dark hero under the header, so only `/` gets the over-dark header. */
export function RouteHeader({ categories }: { categories: NavCategory[] }) {
  return <SiteHeader variant={usePathname() === "/" ? "dark" : "light"} categories={categories} />;
}
