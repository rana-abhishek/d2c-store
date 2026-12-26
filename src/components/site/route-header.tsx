"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./header";

/** The home page has a dark hero under the header, so only `/` gets the over-dark header. */
export function RouteHeader() {
  return <SiteHeader variant={usePathname() === "/" ? "dark" : "light"} />;
}
