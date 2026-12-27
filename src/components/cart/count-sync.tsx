"use client";

import { useEffect } from "react";
import { setCartCount } from "@/components/site/session-events";

/** The cart page knows the exact count, so it tells the header instead of the header asking again. Renders nothing. */
export function CartCountSync({ count }: { count: number }) {
  useEffect(() => setCartCount(count), [count]);
  return null;
}
