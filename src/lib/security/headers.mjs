// What the browser is told about every page. Used by next.config.ts, by scripts/host.mjs and by host/worker.ts.

/**
 * Everything the app loads is its own, so nothing else is allowed in. Pictures and sound that you
 * add yourself are "blob:" addresses. The development server needs eval, the finished app does not.
 */
const csp = (dev) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "media-src 'self' blob: data:",
    "font-src 'self' data:",
    `connect-src 'self' blob: data:${dev ? " ws: http://localhost:*" : ""}`,
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");

/** @returns {[string, string][]} */
export const secure = (dev = false) => [
  ["Content-Security-Policy", csp(dev)],
  ["Strict-Transport-Security", "max-age=31536000"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "SAMEORIGIN"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  // The microphone records voiceovers. Nothing else is ever asked for.
  ["Permissions-Policy", "microphone=(self), camera=(), geolocation=(), payment=()"],
];

/** These change only when a new version of the app is built. */
export const SLOW_TO_CHANGE = ["stills", "media", "og"];
export const KEEP_A_DAY = "public, max-age=86400, stale-while-revalidate=604800";
export const KEEP_FOREVER = "public, max-age=31536000, immutable";
export const NEVER_KEEP = "no-cache, no-store, must-revalidate";
