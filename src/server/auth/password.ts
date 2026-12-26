import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";

/**
 * Salted slow password hashing with Node's scrypt. No dependencies, and no Next.js imports, so stage 5 can reuse it
 * for admin accounts. Stored form: `scrypt$N$r$p$saltBase64$hashBase64`, so the cost can be raised later and old
 * hashes still verify.
 */
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

const COST = { N: 2 ** 15, r: 8, p: 1 };
const KEY_LEN = 64;
const SALT_LEN = 16;
const MAX_MEM = 128 * 1024 * 1024;
/** Upper bounds on parameters read from storage, so a bad row cannot make a login burn unlimited memory. */
const LIMITS = { N: 2 ** 20, r: 32, p: 16 };

function derive(password: string, salt: Buffer, N: number, r: number, p: number, keyLen: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, keyLen, { N, r, p, maxmem: MAX_MEM }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** Returns an error message for a password that is too short or too long, else null. */
export function checkPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  const problem = checkPassword(password);
  if (problem) throw new Error(problem);
  const salt = randomBytes(SALT_LEN);
  const key = await derive(password, salt, COST.N, COST.r, COST.p, KEY_LEN);
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64"), key.toString("base64")].join("$");
}

/** True only for a correct password. A malformed stored hash is a plain `false`. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (password.length > PASSWORD_MAX) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  const ok = (v: number, max: number) => Number.isInteger(v) && v >= 1 && v <= max;
  if (!ok(N, LIMITS.N) || (N & (N - 1)) !== 0 || N < 2 || !ok(r, LIMITS.r) || !ok(p, LIMITS.p)) return false;
  const salt = Buffer.from(parts[4] ?? "", "base64");
  const expected = Buffer.from(parts[5] ?? "", "base64");
  if (!salt.length || !expected.length) return false;
  const actual = await derive(password, salt, N, r, p, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

let dummy: Promise<string> | undefined;

/**
 * Does the same work as a real check against a hash nobody can match. Run it when the email is unknown so that
 * "no such account" and "wrong password" take the same time.
 */
export async function dummyVerify(password: string): Promise<false> {
  dummy ??= hashPassword(randomBytes(24).toString("base64"));
  await verifyPassword(password, await dummy);
  return false;
}
