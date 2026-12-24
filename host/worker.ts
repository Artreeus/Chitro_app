import * as image from "@/app/api/cloudflare/image/route.server";
import * as llm from "@/app/api/cloudflare/llm/route.server";
import * as status from "@/app/api/cloudflare/status/route.server";
import * as transcribe from "@/app/api/cloudflare/transcribe/route.server";
import * as verify from "@/app/api/cloudflare/verify/route.server";
import { visitor } from "@/lib/security/address";
import { door, tell, tooMany } from "@/lib/security/door";
import { secure } from "@/lib/security/headers.mjs";
import type { Kind } from "@/lib/security/shield";

/**
 * The server of the free version on Cloudflare Workers. Pages are ready files that Cloudflare sends
 * by itself, so this runs only for the AI routes, for the film, and for addresses that do not exist.
 */
type Handler = (req: Request) => Promise<Response>;
interface Counter {
  limit(o: { key: string }): Promise<{ success: boolean }>;
}
export interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  KEYS?: Counter;
  SCENES?: Counter;
  AI?: Counter;
}

const ROUTES: Record<string, { GET?: Handler; POST?: Handler }> = { image, llm, status, transcribe, verify };
/** Cloudflare may run many copies of this file. These counters are shared by all copies in one of its cities. */
const SHARED: Partial<Record<Kind, ["KEYS" | "SCENES" | "AI", number]>> = { verify: ["KEYS", 12], llm: ["SCENES", 30], image: ["SCENES", 30], transcribe: ["AI", 120], status: ["AI", 120] };

async function answer(req: Request, env: Env): Promise<Response> {
  const got = door(req.method, req.url, req.headers);
  if (got.stop) return got.stop;
  const { pathname } = new URL(req.url);
  if (!got.api) return pathname.endsWith(".mp4") ? film(req, env) : env.ASSETS.fetch(req);

  const run = ROUTES[got.kind]?.[req.method as "GET" | "POST"];
  if (!run) return Response.json({ ok: false, kind: "bad", message: "There is nothing at this address." }, { status: got.kind === "page" ? 404 : 405 });
  const [name, limit] = SHARED[got.kind]!;
  const all = await env[name]?.limit({ key: `${got.kind}:${visitor(req.headers).key}` });
  if (all && !all.success) return tooMany(true, 60, limit);
  const res = await run(req);
  const headers = new Headers(res.headers);
  tell(headers, got.verdict);
  return new Response(res.body, { status: res.status, headers });
}

/** Safari plays a video only when it can ask for a part of it, and Cloudflare's file service sends whole files. */
export async function film(req: Request, env: Env): Promise<Response> {
  const asked = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const plain = new Headers(req.headers);
  plain.delete("range");
  const file = await env.ASSETS.fetch(new Request(req.url, { method: req.method, headers: plain }));
  const headers = new Headers(file.headers);
  headers.set("Accept-Ranges", "bytes");
  const same = req.headers.get("if-range");
  if (file.status !== 200 || req.method !== "GET" || !asked || (!asked[1] && !asked[2]) || (same && same !== file.headers.get("etag"))) return new Response(file.body, { status: file.status, headers });

  // Chrome asks for "everything from the start", which needs no cutting.
  const told = Number(file.headers.get("content-length"));
  if (told && asked[1] === "0" && (!asked[2] || Number(asked[2]) >= told - 1)) {
    headers.set("Content-Range", `bytes 0-${told - 1}/${told}`);
    return new Response(file.body, { status: 206, headers });
  }
  const all = await file.arrayBuffer();
  const size = all.byteLength;
  const from = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  headers.delete("Content-Length");
  if (from >= size || from > to) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${from}-${to}/${size}`);
  return new Response(new Uint8Array(all, from, to - from + 1), { status: 206, headers });
}

const worker = {
  async fetch(req: Request, env: Env): Promise<Response> {
    const res = await answer(req, env);
    const out = new Response(res.body, res);
    for (const [k, v] of secure()) out.headers.set(k, v);
    return out;
  },
};
export default worker;
