import { describe, expect, it } from "vitest";
import { cleanNext } from "../src/server/auth/next-path";
import { checkPassword, dummyVerify, hashPassword, verifyPassword } from "../src/server/auth/password";
import { normalizePhone, parseAddress } from "../src/server/auth/validate";

describe("passwords", () => {
  it("verifies the right password and refuses a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterz", hash)).toBe(false);
  });
  it("uses a new salt every time and stores the parameters", async () => {
    const [a, b] = await Promise.all([hashPassword("same password 1"), hashPassword("same password 1")]);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^scrypt\$32768\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  });
  it("enforces 10 to 200 characters", async () => {
    expect(checkPassword("123456789")).not.toBeNull();
    expect(checkPassword("1234567890")).toBeNull();
    expect(checkPassword("a".repeat(200))).toBeNull();
    expect(checkPassword("a".repeat(201))).not.toBeNull();
    await expect(hashPassword("short")).rejects.toThrow();
  });
  it("treats a malformed or hostile stored hash as a mismatch", async () => {
    for (const bad of ["", "plain", "scrypt$1$1$1$a", "scrypt$3$8$1$AAAA$AAAA", `scrypt$${2 ** 30}$8$1$AAAA$AAAA`, "bcrypt$1$2$3$4$5"]) {
      expect(await verifyPassword("whatever long", bad)).toBe(false);
    }
  });
  it("dummyVerify always says no", async () => {
    expect(await dummyVerify("anything at all")).toBe(false);
  });
});

describe("cleanNext", () => {
  it("keeps same-site paths", () => {
    expect(cleanNext("/shop/pickles?x=1#a")).toBe("/shop/pickles?x=1#a");
    expect(cleanNext("/")).toBe("/");
  });
  it.each(["//evil.com", "/\\evil.com", "https://evil.com", "evil.com", "", "/a\\b", "/a\nb", "javascript:alert(1)", "/%2F/x".padEnd(600, "a")])(
    "rejects %j",
    (raw) => expect(cleanNext(raw)).toBe("/account"),
  );
  it("rejects non-strings and honours a custom fallback", () => {
    expect(cleanNext(undefined)).toBe("/account");
    expect(cleanNext(["/x"])).toBe("/account");
    expect(cleanNext("//x", "/")).toBe("/");
  });
});

describe("address input", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  const good = { recipient: "Meera Joshi", phone: "98765 43210", line1: "12 Example Road", line2: "", city: "Pune", state: "Maharashtra", pin: "411001" };
  it("accepts a good address and normalizes the phone", () => {
    const { values, errors } = parseAddress(form(good));
    expect(errors).toEqual({});
    expect(values.phone).toBe("9876543210");
  });
  it("checks PIN, phone and lengths", () => {
    expect(parseAddress(form({ ...good, pin: "41100" })).errors.pin).toBeDefined();
    expect(parseAddress(form({ ...good, pin: "4110011" })).errors.pin).toBeDefined();
    expect(parseAddress(form({ ...good, pin: "41100a" })).errors.pin).toBeDefined();
    expect(parseAddress(form({ ...good, phone: "12345" })).errors.phone).toBeDefined();
    expect(parseAddress(form({ ...good, line1: "x".repeat(121) })).errors.line1).toBeDefined();
    expect(parseAddress(form({ ...good, city: "" })).errors.city).toBeDefined();
  });
  it("normalizes +91 numbers", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizePhone("0 9876543210")).toBe("9876543210");
    expect(normalizePhone("5876543210")).toBeNull();
  });
});
