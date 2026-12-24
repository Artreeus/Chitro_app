import { TRAP, ask, trapped, type Kind } from "./shield";
import type { Verdict } from "./limiter";

/** Every request passes here first, on a Node.js server (src/proxy.server.ts) and on Cloudflare (host/worker.ts). */
const AI = /^\/api\/cloudflare\/(status|verify|llm|transcribe|image)$/;

export type Passed = { stop: Response } | { stop: null; api: boolean; kind: Kind; verdict: Verdict };

export function door(method: string, href: string, headers: Headers): Passed {
  const { pathname } = new URL(href);
  const api = pathname.startsWith("/api/");
  if (!["GET", "HEAD", ...(api ? ["POST"] : [])].includes(method)) return { stop: new Response(null, { status: 405, headers: { Allow: api ? "GET, HEAD, POST" : "GET, HEAD" } }) };
  if (href.length > 4000) return { stop: new Response(null, { status: 414 }) };
  if (TRAP.test(pathname)) {
    trapped(headers);
    return { stop: new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } }) };
  }
  const kind = (AI.exec(pathname)?.[1] ?? "page") as Kind;
  const answer = ask(headers, kind);
  return answer.ok ? { stop: null, api, kind, verdict: answer.verdict } : { stop: tooMany(api, answer.wait, answer.limit) };
}

export function tooMany(api: boolean, wait: number, limit: number): Response {
  const headers = { "Retry-After": String(wait), "RateLimit-Limit": String(limit), "RateLimit-Remaining": "0", "RateLimit-Reset": String(wait), "Cache-Control": "no-store" };
  if (api) return Response.json({ ok: false, kind: "slow", message: "Too many requests from this address.", wait }, { status: 429, headers });
  return new Response(slowPage(wait), { status: 429, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}

/** What an API answer says about the allowance that is left. */
export function tell(h: Headers, verdict: Verdict): void {
  h.set("RateLimit-Limit", String(verdict.limit));
  h.set("RateLimit-Remaining", String(verdict.left));
  h.set("Cache-Control", "no-store");
}

function slowPage(wait: number): string {
  const minutes = Math.ceil(wait / 60);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Too many requests</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#041e19;color:#f4f7f5;border-top:8px solid #e2f46c;box-sizing:border-box;font:17px/1.6 system-ui,'Nirmala UI',sans-serif"><main style="max-width:34rem;padding:24px"><h1 style="font-size:42px;line-height:1.1;margin:0 0 12px">Slow down a little</h1><p>This address sent too many requests. Try again in ${wait < 90 ? `${wait} seconds` : `${minutes} minutes`}.</p><p lang="bn">এই ঠিকানা থেকে অনেক বেশি অনুরোধ এসেছে। একটু পরে আবার চেষ্টা করুন।</p></main></body></html>`;
}
