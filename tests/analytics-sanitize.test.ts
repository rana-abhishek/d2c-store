import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routePattern, sanitizeProperties, scrubString } from "@/lib/analytics/sanitize";

const init = vi.fn();
const capture = vi.fn();
vi.mock("posthog-js", () => ({ default: { init, capture } }));

describe("scrubString", () => {
  it("removes order numbers, emails and phone-like digit runs", () => {
    expect(scrubString("order KL-123456 done")).toBe("order [order] done");
    expect(scrubString("kl-654321")).toBe("[order]");
    expect(scrubString("mail asha.rao+x@example.co.in now")).toBe("mail [email] now");
    expect(scrubString("call +91 98765 43210 or 98765-43210 or (022) 2345 6789")).toBe("call [number] or [number] or [number]");
  });
  it("leaves ordinary words and short numbers alone", () => {
    expect(scrubString("Mango pickle, 250 g, qty 2")).toBe("Mango pickle, 250 g, qty 2");
  });
});

describe("sanitizeProperties", () => {
  it("turns URL and path into patterns, drops referrers and scrubs every string", () => {
    const out = sanitizeProperties({
      $current_url: "https://store.example/orders/KL-123456?email=a@b.com",
      $pathname: "/orders/KL-123456",
      $referrer: "https://x.example/orders/KL-123456",
      $initial_referrer: "https://x.example/a",
      $referring_domain: "x.example",
      note: "KL-123456 a@b.com 9876543210",
      nested: { list: ["KL-000001"] },
      quantity: 2,
    });
    expect(out.$current_url).toBe("/orders/[orderNumber]");
    expect(out.$pathname).toBe("/orders/[orderNumber]");
    expect(out).not.toHaveProperty("$referrer");
    expect(out).not.toHaveProperty("$initial_referrer");
    expect(out).not.toHaveProperty("$referring_domain");
    expect(out.note).toBe("[order] [email] [number]");
    expect(out.nested).toEqual({ list: ["[order]"] });
    expect(out.quantity).toBe(2);
    expect(JSON.stringify(out)).not.toMatch(/KL-\d{6}/i);
  });
});

describe("routePattern", () => {
  it("returns patterns, not raw paths", () => {
    expect(routePattern("/shop/pickles/mango-pickle?size=3")).toBe("/shop/[category]/[product]");
    expect(routePattern("/shop/pickles")).toBe("/shop/[category]");
    expect(routePattern("/checkout/placed/KL-123456")).toBe("/checkout/placed/[orderNumber]");
    expect(routePattern("/orders/KL-123456/cancel#x")).toBe("/orders/[orderNumber]/cancel");
    expect(routePattern("/account/addresses/new")).toBe("/account/addresses/new");
    expect(routePattern("/account/addresses/abc-123")).toBe("/account/addresses/[id]");
    expect(routePattern("/")).toBe("/");
  });
  it("never echoes an unknown path", () => {
    expect(routePattern("/somebody@example.com/9876543210")).toBe("/not-found");
  });
});

describe("track", () => {
  beforeEach(() => {
    vi.resetModules();
    init.mockClear();
    capture.mockClear();
    vi.stubGlobal("window", { location: { pathname: "/shop" } });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it("does nothing without a key", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://ph.example");
    const { track, trackPageview } = await import("@/lib/analytics/track");
    track("checkout_started", { items: 2 });
    trackPageview("/shop");
    await flush();
    expect(init).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });

  it("does nothing without a host", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "");
    const { track } = await import("@/lib/analytics/track");
    track("order_cancelled");
    await flush();
    expect(init).not.toHaveBeenCalled();
  });

  it("sends with a key and host, with privacy settings, but never on /admin", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://ph.example");
    const { track, trackPageview } = await import("@/lib/analytics/track");
    track("payment_succeeded", { method: "upi" });
    await flush();
    expect(capture).toHaveBeenCalledWith("payment_succeeded", { method: "upi" });
    expect(init.mock.calls[0]![1]).toMatchObject({ persistence: "memory", autocapture: false, capture_pageview: false, ip: false, person_profiles: "identified_only" });
    trackPageview("/shop/pickles/mango");
    await flush();
    expect(capture).toHaveBeenLastCalledWith("$pageview", { $current_url: "/shop/[category]/[product]", $pathname: "/shop/[category]/[product]" });
    capture.mockClear();
    window.location.pathname = "/admin/orders";
    track("order_cancelled");
    trackPageview("/admin/orders");
    await flush();
    expect(capture).not.toHaveBeenCalled();
  });

  it("before_send drops admin events and scrubs the rest", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://ph.example");
    const { track } = await import("@/lib/analytics/track");
    track("order_cancelled");
    await flush();
    const beforeSend = init.mock.calls[0]![1].before_send as (e: unknown) => { properties: Record<string, unknown> } | null;
    const ev = beforeSend({ event: "x", properties: { $current_url: "https://s.example/orders/KL-123456", $referrer: "https://r.example/a" } });
    expect(ev?.properties).toEqual({ $current_url: "/orders/[orderNumber]" });
    const withPerson = beforeSend({ event: "x", properties: { $heatmap_data: { "http://s/checkout/placed/KL-123456": [] } }, $set: { $current_url: "http://s/?a=1" }, $set_once: { $initial_referrer: "http://r" } }) as Record<string, unknown>;
    expect(withPerson).not.toHaveProperty("$set");
    expect(withPerson).not.toHaveProperty("$set_once");
    expect(withPerson.properties).toEqual({});
    expect(init.mock.calls[0]![1]).toMatchObject({
      capture_heatmaps: false, capture_dead_clicks: false, capture_performance: false, capture_exceptions: false,
      disable_web_experiments: true, save_referrer: false, disable_external_dependency_loading: true,
    });
    window.location.pathname = "/admin";
    expect(beforeSend({ event: "x", properties: {} })).toBeNull();
  });
});

describe("sanitizeProperties allow-list", () => {
  it("removes session-entry, initial, referrer and host keys and keeps ids intact", () => {
    const out = sanitizeProperties({
      $current_url: "http://localhost/shop/pickles/mango?ref=abc&email=a@b.com",
      $session_entry_url: "http://localhost/checkout?foo=bar",
      $session_entry_pathname: "/orders/KL-123456",
      $session_entry_referrer: "http://example.com/private/path?x=1",
      $session_entry_referring_domain: "example.com",
      $session_entry_host: "localhost",
      $prev_pageview_pathname: "/shop/a/b/c",
      $host: "localhost:3000",
      $initial_referrer: "x",
      $session_id: "01a2b6f9-ce6e-7000-8123-4567890ba89b",
      distinct_id: "01a2b6f9-ce6e-7000-8123-1234567890ba",
      $initialization_time: "2026-01-01T00:00:00.000Z",
      valid: true,
    });
    expect(Object.keys(out).filter((k) => /entry|initial_|referr|host|prev_/.test(k))).toEqual([]);
    expect(out.$current_url).toBe("/shop/[category]/[product]");
    expect(out.$session_id).toBe("01a2b6f9-ce6e-7000-8123-4567890ba89b");
    expect(out.distinct_id).toBe("01a2b6f9-ce6e-7000-8123-1234567890ba");
    expect(out.valid).toBe(true);
  });
});
