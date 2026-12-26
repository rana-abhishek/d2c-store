"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", color: "#4a1526", margin: 0, padding: "4rem 1.25rem" }}>
        <main style={{ maxWidth: "40rem", margin: "0 auto" }}>
          <h1 style={{ fontWeight: 400 }}>Something went wrong</h1>
          <p>The page didn’t load. Please try again.</p>
          <button
            type="button"
            onClick={reset}
            style={{ minHeight: 44, padding: "0 28px", borderRadius: 999, border: 0, background: "#f6b21b", color: "#4a1526", font: "inherit", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
          {error.digest && <p style={{ color: "#7a5563" }}>Reference code: {error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
