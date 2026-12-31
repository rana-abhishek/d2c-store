"use client";

/** Scrolls a message into view, so one that appears above or below the button pressed is not missed. */
export function Reveal({ children }: { children: React.ReactNode }) {
  return <div ref={(el) => el?.scrollIntoView({ block: "nearest" })}>{children}</div>;
}
