import type { NextConfig } from "next";
import path from "node:path";
import { KEEP_A_DAY, NEVER_KEEP, SLOW_TO_CHANGE, secure } from "./src/lib/security/headers.mjs";

/**
 * The app can be built in two ways. `npm run build` makes a Node.js server. `npm run host` makes
 * ready files for free hosting: files named *.server.* stay out of it, host/worker.ts does their work.
 */
const files = process.env.CHITRO_BUILD === "files";

const nextConfig: NextConfig = {
  pageExtensions: files ? ["hosted.tsx", "tsx", "ts"] : ["server.tsx", "server.ts", "tsx", "ts"],
  experimental: { proxyClientMaxBodySize: "5mb" },
  devIndicators: false,
  poweredByHeader: false,
  ...(files
    ? { output: "export" as const }
    : {
        headers: async () => [
          { source: "/(.*)", headers: secure(process.env.NODE_ENV === "development").map(([key, value]) => ({ key, value })) },
          { source: `/:kind(${SLOW_TO_CHANGE.join("|")})/:file*`, headers: [{ key: "Cache-Control", value: KEEP_A_DAY }] },
          { source: "/sw.js", headers: [{ key: "Cache-Control", value: NEVER_KEEP }] },
        ],
      }),
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
