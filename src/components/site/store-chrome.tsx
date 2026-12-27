"use client";

import { usePathname } from "next/navigation";

/** The shop's header and footer are not shown on the private admin site. */
export function StoreChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/admin" || path.startsWith("/admin/") ? null : children;
}
