import type { FormState } from "@/components/account/state";

/** What the "Add to cart" actions hand back to the button and the login panel. Never holds a password. */
export type AddState = {
  status: "idle" | "added" | "error" | "login";
  message?: string;
  /** Cart units after the change, for the header. */
  count?: number;
  /** Errors from the login panel's fields. */
  form?: FormState;
};
export const idleAdd: AddState = { status: "idle" };

export type CodeState = { error?: string; done?: string; value?: string };
