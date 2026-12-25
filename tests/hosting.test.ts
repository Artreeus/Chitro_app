import { existsSync, readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker, { film, type Env } from "../host/worker";

const SITE = "https://chitro.example.workers.dev";
const bytes = new Uint8Array(1000).map((_, i) => i % 251);
const env: Env = {
  ASSETS: {
    fetch: async (req) => (new URL(req.url).pathname.endsWith(".mp4") ? new Response(bytes, { headers: { ETag: '"v1"', "Content-Type": "video/mp4", "Content-Length": "1000" } }) : new Response("page", { status: 404 })),
  },
};
let visitor = 0;
const ask = (path: string, init: RequestInit = {}) => new Request(SITE + path, { ...init, headers: { "cf-connecting-ip": `203.0.113.${visitor}`, ...(init.headers as Record<string, string>) } });

beforeEach(() => {
  visitor++;
  vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
});
afterEach(() => vi.unstubAllGlobals());

describe("the free version on Cloudflare", () => {
  it("answers every AI route the app has", async () => {
    for (const name of readdirSync("src/app/api/cloudflare")) {
      // A file called route.ts would stop the build of ready files.
      expect(existsSync(`src/app/api/cloudflare/${name}/route.server.ts`), name).toBe(true);
      const res = await worker.fetch(ask(`/api/cloudflare/${name}`, { method: name === "status" ? "GET" : "POST" }), env);
      expect([200, 401], name).toContain(res.status);
    }
  });
  it("sends the same protection headers as the server version, and keeps no answer", async () => {
    const res = await worker.fetch(ask("/api/cloudflare/status"), env);
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("ratelimit-remaining")).toBe("119");
  });
  it("never offers the owner's key", async () => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "secret");
    vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "0123456789abcdef0123456789abcdef");
    expect(await (await worker.fetch(ask("/api/cloudflare/status"), env)).json()).toEqual({ hasKey: false, hint: "" });
    vi.unstubAllEnvs();
  });
  it("refuses other sites, wrong methods and unknown addresses", async () => {
    const status = async (path: string, init?: RequestInit) => (await worker.fetch(ask(path, init), env)).status;
    expect(await status("/api/cloudflare/status", { headers: { origin: "https://elsewhere.example" } })).toBe(403);
    expect(await status("/api/cloudflare/llm", { method: "GET" })).toBe(405);
    expect(await status("/api/cloudflare/llm", { method: "DELETE" })).toBe(405);
    expect(await status("/api/other")).toBe(404);
    expect(await status("/nowhere")).toBe(404);
  });
  it("stops one visitor and lets the next one in", async () => {
    const many = async () => (await worker.fetch(ask("/api/cloudflare/verify", { method: "POST" }), env)).status;
    const got = [];
    for (let i = 0; i < 14; i++) got.push(await many());
    expect(got.filter((s) => s === 429)).toHaveLength(2);
    visitor++;
    expect(await many()).toBe(401);
  });
  it("listens to the counters that all copies share", async () => {
    const seen: string[] = [];
    const full = { ...env, SCENES: { limit: async ({ key }: { key: string }) => (seen.push(key), { success: false }) } };
    const res = await worker.fetch(ask("/api/cloudflare/llm", { method: "POST", body: "{}" }), full);
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(seen).toEqual([`llm:203.0.113.${visitor}`]);
  });
  it("sends parts of the film, which Safari needs", async () => {
    const part = async (range: string, more = {}) => film(ask("/media/x.mp4", { headers: { range, ...more } }), env);
    for (const [range, from, to] of [["bytes=0-", 0, 999], ["bytes=0-1", 0, 1], ["bytes=100-199", 100, 199], ["bytes=-10", 990, 999], ["bytes=990-5000", 990, 999]] as const) {
      const res = await part(range);
      expect(res.status, range).toBe(206);
      expect(res.headers.get("content-range"), range).toBe(`bytes ${from}-${to}/1000`);
      expect(new Uint8Array(await res.arrayBuffer()), range).toEqual(bytes.slice(from, to + 1));
    }
    expect((await part("bytes=1000-")).status).toBe(416);
    expect((await part("lines=1-2")).status).toBe(200);
    expect((await part("bytes=0-1", { "if-range": '"old"' })).status).toBe(200);
  });
  it("runs code only for the AI routes and the film", () => {
    const settings = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
    expect(settings.assets.run_worker_first).toEqual(["/api/*", "/media/*.mp4"]);
    expect(settings.observability.enabled).toBe(false);
    expect(settings.ratelimits.map((r: { name: string }) => r.name)).toEqual(["KEYS", "SCENES", "AI"]);
  });
});
