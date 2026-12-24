"use client";

/** Shown only when the app's own frame fails, so it brings its own styles and speaks both languages. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#041e19", color: "#f4f7f5", fontFamily: "system-ui, 'Nirmala UI', sans-serif", borderTop: "8px solid #e2f46c", boxSizing: "border-box" }}>
        <title>Chitro</title>
        <main style={{ maxWidth: 560, padding: 24 }}>
          <h1 style={{ fontSize: 44, lineHeight: 1.05, margin: 0 }}>Chitro could not open</h1>
          <p lang="bn" style={{ fontSize: 24, margin: "10px 0 0" }}>চিত্র খোলা যায়নি</p>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "#a9c3b8" }}>
            Your videos are safe in this browser. <span lang="bn">আপনার ভিডিওগুলো এই ব্রাউজারে নিরাপদ আছে।</span>
          </p>
          <p style={{ fontFamily: "monospace", fontSize: 13, color: "#7f9f92", overflowWrap: "anywhere" }}>{error instanceof Error ? error.message : String(error)}</p>
          <button type="button" onClick={() => retry()} style={{ marginTop: 12, padding: "14px 26px", border: 0, borderRadius: "4px 4px 14px 14px", background: "#e2f46c", color: "#041e19", fontSize: 17, fontWeight: 700, cursor: "pointer" }}>
            Try again, আবার চেষ্টা করুন
          </button>
        </main>
      </body>
    </html>
  );
}
