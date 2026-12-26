import { expect, it } from "vitest";
import { estimateDelivery, type PinZone } from "../src/lib/delivery";

const zones: PinZone[] = [
  { name: "North", firstDigits: ["1", "2"], minDays: 3, maxDays: 5 },
  { name: "West", firstDigits: ["3", "4"], minDays: 2, maxDays: 4 },
  { name: "South", firstDigits: ["5", "6"], minDays: 4, maxDays: 6 },
  { name: "East and North-east", firstDigits: ["7", "8"], minDays: 5, maxDays: 7 },
  { name: "Central", firstDigits: ["9"], minDays: 4, maxDays: 6 },
];
const sat = new Date("2026-12-26T06:00:00Z"); // Saturday 26 December, 11:30 IST

const by = (pin: string, now = sat) => {
  const r = estimateDelivery(pin, zones, now);
  if (!r.ok) throw new Error(r.error);
  return r;
};

it("matches the drawing: West from Saturday is Thursday, 31 December", () => {
  expect(by("411001").label).toBe("Thursday, 31 December");
  expect(by("411001").zone).toBe("West");
});
it("covers each zone, counting the latest and the earliest day", () => {
  expect([by("110001"), by("400001"), by("560001"), by("700001"), by("900001")].map((r) => [r.zone, r.earliest, r.latest])).toEqual([
    ["North", "2026-12-30", "2027-01-01"],
    ["West", "2026-12-29", "2026-12-31"],
    ["South", "2026-12-31", "2027-01-02"],
    ["East and North-east", "2027-01-01", "2027-01-04"],
    ["Central", "2026-12-31", "2027-01-02"],
  ]);
});
it("skips Sundays and never lands on one", () => {
  for (let d = 0; d < 14; d++) {
    const now = new Date(Date.UTC(2026, 11, 20 + d, 6));
    for (const pin of ["110001", "411001", "560001", "700001"]) {
      expect(new Date(by(pin, now).latest + "T00:00:00Z").getUTCDay()).not.toBe(0);
    }
  }
});
it("starts counting from the India day: IST midnight boundary", () => {
  // 18:29 UTC Friday 25 Dec is 23:59 IST Friday; 18:30 UTC is 00:00 IST Saturday.
  expect(by("411001", new Date("2026-12-25T18:29:00Z")).latest).toBe("2026-12-30");
  expect(by("411001", new Date("2026-12-25T18:30:00Z")).latest).toBe("2026-12-31");
});
it("a Sunday start counts from Monday", () => {
  expect(by("411001", new Date("2026-12-27T06:00:00Z")).latest).toBe("2026-12-31");
});
it("rejects bad PINs", () => {
  for (const bad of ["", "41100", "4110011", "011001", "41100a", " 411001", "411 001", "4.1100"]) {
    const r = estimateDelivery(bad, zones, sat);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("invalid");
  }
});
it("rejects a PIN whose zone is not configured", () => {
  const r = estimateDelivery("411001", zones.filter((z) => z.name !== "West"), sat);
  expect(r).toMatchObject({ ok: false, reason: "unknown" });
});
