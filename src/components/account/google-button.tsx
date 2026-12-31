import { outlineButton } from "./field";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum";

/** The Google "G" mark, drawn inline so nothing is fetched from another site. */
function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

/**
 * "Continue with Google" and the "or" divider under it. A plain form to the server start route, so it works without
 * JavaScript. Put it above the email form. `children` are hidden fields (the "Add to cart" panel sends the item).
 */
export function GoogleSignIn({ next, method = "get", children }: { next: string; method?: "get" | "post"; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <form action="/auth/google/start" method={method}>
        <input type="hidden" name="next" value={next} />
        {children}
        <button type="submit" className={`${outlineButton} min-h-12 w-full gap-3 ${focus}`}>
          <GoogleMark />
          Continue with Google
        </button>
      </form>
      <div className="mt-6 flex items-center gap-3 text-muted" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-rule" aria-hidden="true" />
        <span aria-hidden="true">or</span>
        <span className="h-px flex-1 bg-rule" aria-hidden="true" />
      </div>
    </div>
  );
}

export const GOOGLE_ERROR = "We could not sign you in with Google. Please try again, or use your email and password.";
export const GOOGLE_SLOW = "Too many tries. Please wait a few minutes and try again.";
