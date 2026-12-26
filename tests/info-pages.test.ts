import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { footerColumns } from "@/components/site/nav";

const routes = ["our-kitchen", "ingredients", "delivery", "returns", "storage-guide", "contact", "privacy", "terms"];

describe("information pages", () => {
  it.each(routes)("%s has a page with noindex metadata", async (r) => {
    expect(existsSync(`src/app/${r}/page.tsx`)).toBe(true);
    const mod = await import(`../src/app/${r}/page.tsx`);
    expect(mod.metadata.title).toBeTruthy();
    expect(mod.metadata.robots).toEqual({ index: false, follow: false });
  });

  it("every footer help and about link that this lane owns exists", () => {
    const hrefs = footerColumns.flatMap((c) => c.links.map((l) => l.href as string));
    for (const r of routes) expect(hrefs).toContain(`/${r}`);
  });

  it("has not-found, error and global-error files", () => {
    for (const f of ["not-found", "error", "global-error"]) expect(existsSync(`src/app/${f}.tsx`)).toBe(true);
  });
});
