import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFooterColumns } from "@/components/site/nav";

const routes = ["our-kitchen", "ingredients", "delivery", "returns", "storage-guide", "contact", "privacy", "terms"];

describe("information pages", () => {
  it.each(routes)("%s has a page with noindex metadata", async (r) => {
    expect(existsSync(`src/app/${r}/page.tsx`)).toBe(true);
    const mod = await import(`../src/app/${r}/page.tsx`);
    expect(mod.metadata.title).toBeTruthy();
    expect(mod.metadata.robots).toEqual({ index: false, follow: false });
  });

  it("every footer help and about link that this lane owns exists", () => {
    const hrefs = buildFooterColumns([]).flatMap((c) => c.links.map((l) => l.href as string));
    for (const r of routes) expect(hrefs).toContain(`/${r}`);
  });

  it("has not-found, error and global-error files", () => {
    for (const f of ["not-found", "error", "global-error"]) expect(existsSync(`src/app/${f}.tsx`)).toBe(true);
  });
});

describe("delivery page matches the seed catalogue", () => {
  it("quotes the seeded fee, free-delivery limit and day range", async () => {
    const { readFileSync } = await import("node:fs");
    const { settings } = await import("../src/server/seed/catalog");
    const src = readFileSync("src/app/delivery/page.tsx", "utf8");
    const fee = (settings.delivery_fee_paise as number) / 100;
    const free = (settings.free_delivery_min_paise as number) / 100;
    const zones = settings.pin_zones as { minDays: number; maxDays: number }[];
    const min = Math.min(...zones.map((z) => z.minDays));
    const max = Math.max(...zones.map((z) => z.maxDays));
    expect(src).toContain(`₹${fee} for each order`);
    expect(src).toContain(`₹${free} or more`);
    expect(src).toContain(`${min} to ${max} days`);
  });
});

describe("internal links resolve to real routes", () => {
  it("every literal href in the site shell and info components points at an existing page", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const files = ["site", "info"].flatMap((d) => readdirSync(`src/components/${d}`).map((f) => `src/components/${d}/${f}`)).filter((f) => /\.tsx?$/.test(f));
    const hrefs = new Set<string>();
    for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/href[:=]\s*\{?\s*"(\/[^"?#]*)"/g)) hrefs.add(m[1]!);
    expect(hrefs.size).toBeGreaterThan(10);
    for (const h of hrefs) {
      const dir = h === "/" ? "src/app" : `src/app${h}`;
      expect(existsSync(`${dir}/page.tsx`), `${h} has no page`).toBe(true);
    }
  });
});
