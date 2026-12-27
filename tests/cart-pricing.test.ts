import { describe, expect, it } from "vitest";
import { giftBoxPrice } from "../src/lib/gift-box";
import { priceCart } from "../src/server/cart";
import { checkCode, discountAmount, normalizeCode, type DiscountCode } from "../src/server/discount";

const now = new Date("2026-12-27T10:00:00Z");
const code = (o: Partial<DiscountCode> = {}): DiscountCode => ({
  code: "KAIRI10", kind: "percent", value: 10, minSubtotalPaise: 0, startsAt: null, endsAt: null, active: true, maxUses: null, usedCount: 0, ...o,
});
const price = (lineTotals: number[], c: DiscountCode | null = null) =>
  priceCart({ lineTotals, code: c, freeDeliveryMinPaise: 99_900, deliveryFeePaise: 7_900, now });

describe("normalizeCode", () => {
  it("trims and upper-cases", () => expect(normalizeCode("  kairi10 ")).toBe("KAIRI10"));
  it("treats non-text as empty", () => expect(normalizeCode(null)).toBe(""));
});

describe("discount rules", () => {
  it("percent rounds down to whole paise", () => {
    expect(discountAmount({ kind: "percent", value: 10 }, 12_345)).toBe(1_234);
    expect(discountAmount({ kind: "percent", value: 33 }, 101)).toBe(33);
  });
  it("flat is capped at the subtotal", () => {
    expect(discountAmount({ kind: "flat", value: 15_000 }, 9_000)).toBe(9_000);
    expect(discountAmount({ kind: "flat", value: 15_000 }, 20_000)).toBe(15_000);
  });
  it("refuses inactive, early, expired, used-up and too-small", () => {
    expect(checkCode(code({ active: false }), 50_000, now)).toEqual({ ok: false, reason: "This code is not active." });
    expect(checkCode(code({ startsAt: new Date("2026-12-28T00:00:00Z") }), 50_000, now)).toMatchObject({ ok: false, reason: "This code is not valid yet." });
    expect(checkCode(code({ endsAt: new Date("2026-12-26T00:00:00Z") }), 50_000, now)).toMatchObject({ ok: false, reason: "This code has expired." });
    expect(checkCode(code({ maxUses: 5, usedCount: 5 }), 50_000, now)).toMatchObject({ ok: false, reason: "This code has been used up." });
    expect(checkCode(code({ minSubtotalPaise: 50_000 }), 49_999, now)).toEqual({ ok: false, reason: "Add ₹1 more to use this code." });
    expect(checkCode(code({ minSubtotalPaise: 80_000 }), 50_000, now)).toEqual({ ok: false, reason: "Add ₹300 more to use this code." });
  });
  it("accepts at the exact minimum, with room under the use limit, and inside the dates", () => {
    expect(checkCode(code({ minSubtotalPaise: 50_000 }), 50_000, now)).toEqual({ ok: true, amountPaise: 5_000 });
    expect(checkCode(code({ maxUses: 5, usedCount: 4 }), 10_000, now).ok).toBe(true);
    expect(checkCode(code({ startsAt: new Date("2026-12-27T10:00:00Z"), endsAt: new Date("2026-12-27T10:00:00Z") }), 10_000, now).ok).toBe(true);
  });
});

describe("priceCart", () => {
  it("adds up subtotal, discount, delivery and total", () => {
    expect(price([30_000, 20_000], code())).toMatchObject({ subtotalPaise: 50_000, discountPaise: 5_000, deliveryPaise: 7_900, totalPaise: 52_900, codeProblem: null });
  });
  it("delivery is free at exactly the limit and charged one paise below", () => {
    expect(price([99_900])).toMatchObject({ deliveryPaise: 0, totalPaise: 99_900, freeDeliveryGapPaise: 0 });
    expect(price([99_899])).toMatchObject({ deliveryPaise: 7_900, totalPaise: 107_799, freeDeliveryGapPaise: 1 });
  });
  it("tests the free delivery limit after the discount", () => {
    // 10% off 100,000 leaves 90,000: below the limit, so delivery is charged.
    expect(price([100_000], code())).toMatchObject({ discountPaise: 10_000, deliveryPaise: 7_900, freeDeliveryGapPaise: 9_900 });
  });
  it("drops a code that cannot be used and says why", () => {
    const p = price([20_000], code({ minSubtotalPaise: 50_000 }));
    expect(p.discountPaise).toBe(0);
    expect(p.codeProblem).toBe("Add ₹300 more to use this code.");
    expect(p.totalPaise).toBe(27_900);
  });
  it("an empty cart costs nothing", () => {
    expect(price([], code())).toMatchObject({ subtotalPaise: 0, discountPaise: 0, deliveryPaise: 0, totalPaise: 0, freeDeliveryGapPaise: 0 });
  });
  it("prices a gift box line from its jars plus the box", () => {
    const box = giftBoxPrice({ pricePaise: 12_000 }, [{ pricePaise: 32_000 }, { pricePaise: 18_000 }, { pricePaise: 18_000 }]);
    expect(box).toBe(80_000);
    expect(price([box, 10_000])).toMatchObject({ subtotalPaise: 90_000, deliveryPaise: 7_900 });
  });
});
