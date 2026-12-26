/** What an account server action hands back to its form. Never holds a password. */
export type FormState = {
  error?: string;
  hint?: string;
  done?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Partial<Record<string, string>>;
};
