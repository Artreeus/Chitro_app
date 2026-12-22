import "server-only";
import { onWorkers } from "../security/address";
import { enter, isLocal, lend } from "../security/shield";
import { IMAGE, LLM_MODELS, WHISPER } from "./models";
import type { CfErrorKind } from "./errors";

/**
 * Server side of the local proxy. Browsers cannot call api.cloudflare.com directly (no CORS), so
 * these helpers forward requests from the Next.js route handlers. Nothing is logged or stored.
 */
const API = "https://api.cloudflare.com/client/v4";

export interface Credentials {
  token: string;
  accountId: string;
}

export const fail = (kind: CfErrorKind, message: string, status = 400, wait?: number) =>
  Response.json({ ok: false, kind, message, ...(wait ? { wait } : {}) }, { status, headers: { "Cache-Control": "no-store", ...(wait ? { "Retry-After": String(wait) } : {}) } });

/** The key in .env.local belongs to the owner. Visitors get it only when the owner says so. */
export const mayUseOwnKey = (req: Request) => isLocal(req.headers) || process.env.CHITRO_SHARE_KEY === "yes";

/** Keys typed in Settings win, so switching accounts is quick. Otherwise .env.local is used. */
export function credentials(req: Request): Credentials & { lent: boolean } {
  const h = req.headers;
  const own = !h.get("x-cf-token") && mayUseOwnKey(req);
  return {
    token: (h.get("x-cf-token") || (own ? process.env.CLOUDFLARE_API_TOKEN : "") || "").trim(),
    accountId: (h.get("x-cf-token") ? h.get("x-cf-account") || "" : own ? process.env.CLOUDFLARE_ACCOUNT_ID || "" : "").trim(),
    lent: own && !isLocal(h),
  };
}

function siteHost(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").hostname.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Only pages of this app may use the proxy. Without this check any website open in the same
 * browser could spend the Neurons of the key in .env.local.
 */
export function guard(req: Request): Response | null {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  const name = host.replace(/:\d+$/, "");
  const extra = [siteHost(), ...(process.env.CHITRO_ALLOWED_HOSTS ?? "").toLowerCase().split(",").map((s) => s.trim())].filter(Boolean);
  if (!onWorkers() && !["localhost", "127.0.0.1", "[::1]", ...extra].includes(name)) return fail("blocked", "This address is not on the list of allowed hosts.", 403);
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return fail("blocked", "Requests from other sites are not allowed.", 403);
  const origin = req.headers.get("origin");
  if (origin) {
    let from = "";
    try {
      from = new URL(origin).host.toLowerCase();
    } catch {
      /* "null" and malformed origins stay empty and are refused */
    }
    if (from !== host) return fail("blocked", "Requests from other sites are not allowed.", 403);
  }
  return null;
}

export const validAccount = (id: string) => /^[a-f0-9]{32}$/i.test(id);
const ALLOWED = new Set<string>([...LLM_MODELS.map((m) => m.id), WHISPER.base.id, WHISPER.turbo.id, IMAGE.id]);

interface CfEnvelope {
  success?: boolean;
  result?: unknown;
  errors?: { code?: number; message?: string }[];
}
export type CfResult = { ok: true; result: unknown } | { ok: false; kind: CfErrorKind; message: string; status: number };

function classify(status: number, code: number, message: string): CfErrorKind {
  if (code === 3036 || /daily free allocation/i.test(message)) return "quota";
  if (code === 3040 || status === 429 || status === 503) return "busy";
  if ([5007, 5028, 3042, 5035, 7000, 7003].includes(code) || status === 410) return "model";
  if (code === 3007 || status === 408 || status === 504 || status === 524) return "timeout";
  if (status === 401 || status === 403 || [10000, 9109, 6003, 1000, 1001].includes(code)) return "auth";
  return "bad";
}

export async function cloudflare(path: string, cred: Credentials, init: { method?: string; body?: BodyInit; type?: string; timeout?: number } = {}): Promise<CfResult> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${cred.token}`, ...(init.type ? { "Content-Type": init.type } : {}) },
      body: init.body,
      cache: "no-store",
      signal: AbortSignal.timeout(init.timeout ?? 30_000),
    });
  } catch (e) {
    const slow = e instanceof Error && e.name === "TimeoutError";
    return { ok: false, kind: slow ? "timeout" : "network", message: slow ? "Cloudflare did not answer in time." : "Could not reach Cloudflare.", status: slow ? 504 : 502 };
  }
  const data = (await res.json().catch(() => null)) as CfEnvelope | null;
  if (res.ok && data && data.success !== false) return { ok: true, result: data.result };
  const err = data?.errors?.[0];
  const message = err?.message ?? `Cloudflare answered with status ${res.status}.`;
  return { ok: false, kind: classify(res.status, err?.code ?? 0, message), message, status: res.status >= 400 ? res.status : 502 };
}

export function runModel(model: string, cred: Credentials, body: BodyInit, type: string, timeout: number): Promise<CfResult> {
  if (!ALLOWED.has(model)) return Promise.resolve({ ok: false, kind: "bad", message: "This model is not on the free list.", status: 400 });
  return cloudflare(`/accounts/${cred.accountId}/ai/run/${model}`, cred, { method: "POST", body, type, timeout });
}

/** Shared start of every model route: origin check, key check, then a place in the line. */
export async function withKey(req: Request, run: (cred: Credentials) => Promise<Response>): Promise<Response> {
  const blocked = guard(req);
  if (blocked) return blocked;
  const cred = credentials(req);
  if (!cred.token || !cred.accountId) return fail("no-key", "No Cloudflare key is set.", 401);
  if (!validAccount(cred.accountId)) return fail("auth", "The Account ID should be 32 letters and digits.", 400);
  const leave = enter(req.headers);
  if (!leave) return fail("slow", "Too many requests at the same time.", 429, 3);
  try {
    const wait = cred.lent ? lend(req.headers) : 0;
    if (wait) return fail("slow", "Today's share of the lent key is used up.", 429, wait);
    return await run(cred);
  } finally {
    leave();
  }
}

/** Reads a body, but never more than `max` bytes, whatever its header claims. */
export async function readBody(req: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!req.body) return new Uint8Array();
  const told = req.headers.get("content-length");
  if (Number(told ?? 0) > max) return null;
  // With a length up front the server never reads past it, so the whole body can be taken in one step.
  if (told) {
    const whole = new Uint8Array(await req.arrayBuffer());
    return whole.length > max ? null : whole;
  }
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of req.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > max) return null;
    parts.push(part);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}
export async function readJson(req: Request, max: number): Promise<unknown> {
  const body = await readBody(req, max);
  if (!body) return null;
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
}

export const relay = (r: Extract<CfResult, { ok: false }>) => fail(r.kind, r.message, r.status);
