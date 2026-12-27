import { describe, expect, it } from "vitest";
import { formatPaiseExact } from "@/lib/money";

describe("formatPaiseExact", () => {
  it("keeps paise when present", () => {
    expect(formatPaiseExact(9950)).toBe("₹99.50");
    expect(formatPaiseExact(123405)).toBe("₹1,234.05");
  });
  it("shows whole rupees without decimals", () => {
    expect(formatPaiseExact(15000)).toBe("₹150");
    expect(formatPaiseExact(0)).toBe("₹0");
  });
});
