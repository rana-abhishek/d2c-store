import { expect, it } from "vitest";
import { formatPaise } from "../src/lib/money";

it("formats paise as rupees with Indian grouping", () => {
  expect(formatPaise(32000)).toBe("₹320");
  expect(formatPaise(123400)).toBe("₹1,234");
  expect(formatPaise(12345600)).toBe("₹1,23,456");
  expect(formatPaise(0)).toBe("₹0");
});
it("rounds down part rupees and guards bad input", () => {
  expect(formatPaise(32099)).toBe("₹320");
  expect(formatPaise(-500)).toBe("₹0");
  expect(formatPaise(Number.NaN)).toBe("₹0");
});
