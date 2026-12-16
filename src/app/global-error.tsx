"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "96px 24px", textAlign: "center" }}>
          <p style={{ color: "#dc2626", fontWeight: 700, fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Server error
          </p>
          <h1 style={{ marginTop: 12, fontSize: 30, fontWeight: 900, color: "#0f172a" }}>
            Something went wrong
          </h1>
          <p style={{ marginTop: 12, color: "#475569", fontSize: 14 }}>
            The service is temporarily unavailable. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 32, padding: "10px 20px", borderRadius: 999, border: "none", background: "#0f172a", color: "#fff", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
