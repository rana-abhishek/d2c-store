"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackPageview } from "@/lib/analytics/track";

/** Sends one page view per route change, with the route pattern and never the raw URL. Renders nothing. */
export function AnalyticsProvider() {
  const pathname = usePathname();
  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);
  return null;
}
