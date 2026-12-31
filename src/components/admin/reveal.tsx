"use client";

import { useEffect, useRef } from "react";

/**
 * Scrolls a message into view, so one that appears above or below the button pressed is not missed.
 * `on` is the action result: it scrolls once per result, never on a re-render from typing.
 */
export function Reveal({ on, children }: { on: unknown; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [on]);
  return <div ref={ref}>{children}</div>;
}
