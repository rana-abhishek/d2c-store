import { describe, expect, it } from "vitest";
import { lastTenDigits, normalizeOrderNumber } from "../src/lib/orders";
import { makeVisitorToken, readVisitorToken } from "../src/server/orders/visitor";

describe("order number", () => {
  it("accepts a missing prefix, any case and spaces", () => {
    for (const v of ["KL-001042", "kl-001042", " 001042 ", "KL001042", "kl 001042"]) expect(normalizeOrderNumber(v)).toBe("KL-001042");
  });
  it("accepts seeded sample order numbers", () => {
    for (const v of ["SM-0001", "sm0001"]) expect(normalizeOrderNumber(v)).toBe("SM-0001");
  });
  it("refuses anything that is not KL- plus 6 digits", () => {
    for (const v of ["KL-1042", "KL-0010422", "XX-001042", "", "KL-00104a", null, 1042]) expect(normalizeOrderNumber(v)).toBeNull();
  });
});

describe("phone", () => {
  it("compares the last 10 digits only", () => {
    expect(lastTenDigits("+91 90000 00001")).toBe("9000000001");
    expect(lastTenDigits("090000-00001")).toBe("9000000001");
    expect(lastTenDigits("12345")).toBeNull();
    expect(lastTenDigits(undefined)).toBeNull();
  });
});

describe("visitor cookie", () => {
  const now = Date.now();
  it("allows exactly the signed order for 30 minutes", () => {
    const t = makeVisitorToken("KL-001042", now);
    expect(readVisitorToken(t, now + 29 * 60_000)).toBe("KL-001042");
    expect(readVisitorToken(t, now + 31 * 60_000)).toBeNull();
  });
  it("rejects a changed order number, expiry or signature", () => {
    const [n, e, s] = makeVisitorToken("KL-001042", now).split(".");
    expect(readVisitorToken(`KL-009999.${e}.${s}`, now)).toBeNull();
    expect(readVisitorToken(`${n}.${Number(e) + 600000}.${s}`, now)).toBeNull();
    expect(readVisitorToken(`${n}.${e}.${s}x`, now)).toBeNull();
    expect(readVisitorToken(undefined, now)).toBeNull();
    expect(readVisitorToken("junk", now)).toBeNull();
  });
});
