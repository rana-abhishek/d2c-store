"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-gutter py-16 lg:py-24">
      <h1 className="text-[length:var(--text-h1)] leading-[1.05] lg:text-[length:var(--text-h2-lg)]">
        Something went wrong
      </h1>
      <p className="mt-3.5 text-lead">The page didn’t load. Your cart is safe. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-7 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-pill bg-saffron px-7 py-2.5 font-semibold text-plum"
      >
        Try again
      </button>
      {error.digest && <p className="mt-6 text-small text-muted">Reference code: {error.digest}</p>}
    </div>
  );
}
