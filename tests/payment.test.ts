import { describe, expect, it } from "vitest";
import { simulatePayment } from "../src/server/payment";

const now = new Date("2026-12-27T00:00:00Z");

describe("simulatePayment", () => {
  it("upi: success@demo goes through, fail@demo is declined, anything else is invalid", () => {
    expect(simulatePayment("upi", { upiId: "success@demo" }, now)).toMatchObject({ status: "success" });
    expect(simulatePayment("upi", { upiId: " FAIL@demo " }, now)).toMatchObject({ status: "declined" });
    expect(simulatePayment("upi", { upiId: "me@oksbi" }, now)).toMatchObject({ status: "invalid", errors: { upiId: expect.any(String) } });
    expect(simulatePayment("upi", {}, now).status).toBe("invalid");
  });

  it("card: test numbers, future expiry, 3 digit cvv", () => {
    const ok = { cardNumber: "4000 0000 0000 0001", expiry: "12 / 30", cvv: "123" };
    expect(simulatePayment("card", ok, now)).toMatchObject({ status: "success", ref: expect.stringMatching(/^SIM-CARD-[A-Z0-9]{4}$/) });
    expect(simulatePayment("card", { ...ok, cardNumber: "4000000000000002", expiry: "12/30" }, now).status).toBe("declined");
    expect(simulatePayment("card", { ...ok, cardNumber: "4242 4242 4242 4242" }, now)).toMatchObject({ status: "invalid", errors: { cardNumber: expect.any(String) } });
    expect(simulatePayment("card", { ...ok, expiry: "11 / 26" }, now)).toMatchObject({ status: "invalid", errors: { expiry: expect.any(String) } });
    expect(simulatePayment("card", { ...ok, expiry: "13 / 30" }, now).status).toBe("invalid");
    expect(simulatePayment("card", { ...ok, cvv: "12" }, now)).toMatchObject({ status: "invalid", errors: { cvv: expect.any(String) } });
    expect(simulatePayment("card", { ...ok, expiry: "12 / 26" }, now).status).toBe("success");
  });

  it("netbanking and cash on delivery", () => {
    expect(simulatePayment("netbanking", { bank: "demo-ok" }, now)).toMatchObject({ status: "success" });
    expect(simulatePayment("netbanking", { bank: "demo-fail" }, now).status).toBe("declined");
    expect(simulatePayment("netbanking", { bank: "hdfc" }, now).status).toBe("invalid");
    expect(simulatePayment("cod", {}, now)).toMatchObject({ status: "success", ref: expect.stringMatching(/^SIM-COD-/) });
  });

  it("never echoes the typed values", () => {
    const r = simulatePayment("card", { cardNumber: "4111 1111 1111 1111", expiry: "12/30", cvv: "999" }, now);
    expect(JSON.stringify(r)).not.toMatch(/4111|999/);
  });
});
