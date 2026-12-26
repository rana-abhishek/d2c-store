/** Input checks shared by the account pages. All run on the server. */
export const EMAIL_MAX = 254;
export const NAME_MAX = 80;

export const cleanEmail = (raw: unknown) => String(raw ?? "").trim().toLowerCase();
export const cleanText = (raw: unknown) => String(raw ?? "").trim().replace(/\s+/g, " ");

export function checkEmail(email: string): string | null {
  if (!email) return "Enter your email.";
  if (email.length > EMAIL_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
  return null;
}

export function checkName(name: string): string | null {
  if (!name) return "Enter your name.";
  if (name.length > NAME_MAX) return `Use at most ${NAME_MAX} characters.`;
  return null;
}

/** Indian mobile number: 10 digits starting 6 to 9, with an optional +91, 91 or 0 in front. Returns the 10 digits, or null. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export type AddressInput = {
  recipient: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pin: string;
};
export type AddressErrors = Partial<Record<keyof AddressInput, string>>;

const LIMITS = { recipient: 80, line1: 120, line2: 120, city: 60, state: 60 } as const;

export function parseAddress(form: FormData): { values: AddressInput; errors: AddressErrors } {
  const values: AddressInput = {
    recipient: cleanText(form.get("recipient")),
    phone: String(form.get("phone") ?? "").trim().slice(0, 30),
    line1: cleanText(form.get("line1")),
    line2: cleanText(form.get("line2")),
    city: cleanText(form.get("city")),
    state: cleanText(form.get("state")),
    pin: String(form.get("pin") ?? "").trim(),
  };
  const errors: AddressErrors = {};
  for (const k of ["recipient", "line1", "city", "state"] as const) {
    if (!values[k]) errors[k] = "This is needed.";
  }
  for (const k of ["recipient", "line1", "line2", "city", "state"] as const) {
    if (values[k].length > LIMITS[k]) errors[k] = `Use at most ${LIMITS[k]} characters.`;
  }
  const phone = normalizePhone(values.phone);
  if (!phone) errors.phone = "Enter a 10 digit mobile number.";
  else values.phone = phone;
  if (!/^\d{6}$/.test(values.pin)) errors.pin = "Enter a 6 digit PIN code.";
  return { values, errors };
}
