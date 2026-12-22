import type { Word } from "../schema";
import { CfError, type CfErrorKind } from "./errors";
import { LLM_MODELS, WHISPER, estimateTokens, imageNeurons, llmNeurons, whisperNeurons, type WhisperKey } from "./models";
import { hasKey, markSpent, neuronsLeft, recordUsage, settings, type UsageKind } from "./store";

type Ok<T> = { ok: true } & T;
type Bad = { ok: false; kind: CfErrorKind; message: string; wait?: number };

function keyHeaders(): Record<string, string> {
  const s = settings.get();
  return s.token && s.accountId ? { "x-cf-token": s.token, "x-cf-account": s.accountId } : {};
}

async function call<T>(path: string, init: RequestInit, signal?: AbortSignal, tries = 0): Promise<Ok<T>> {
  let res: Response;
  try {
    res = await fetch(`/api/cloudflare/${path}`, { ...init, headers: { ...keyHeaders(), ...(init.headers as Record<string, string>) }, signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new CfError("network", "The local proxy did not answer. Is the app still running?");
  }
  const data = (await res.json().catch(() => null)) as Ok<T> | Bad | null;
  if (!data) throw new CfError("bad", `Unexpected answer (${res.status}).`);
  if (!data.ok) {
    if (data.kind === "quota") markSpent();
    // A short queue is not worth troubling anyone about.
    if (data.kind === "slow" && (data.wait ?? 99) <= 15 && tries < 3) {
      await wait((data.wait ?? 1) * 1000 + Math.random() * 400, signal);
      return call(path, init, signal, tries + 1);
    }
    throw new CfError(data.kind, data.message, data.wait);
  }
  return data;
}

/** The free lock: a call that could pass the daily allowance is never sent. */
function reserve(neurons: number): void {
  if (!hasKey()) throw new CfError("no-key", "No Cloudflare key is set.");
  if (settings.get().freeLock && neurons > neuronsLeft()) throw new CfError("budget", "This could go past today's free Neurons.");
}

/* ------------------------------------------------------------- account */

export interface VerifyResult {
  needsAccountId?: boolean;
  accountId?: string;
  accountName?: string;
  accounts: { id: string; name: string }[];
}
export const verifyToken = (token: string, accountId: string) =>
  call<VerifyResult>("verify", { method: "POST", headers: { "x-cf-token": token.trim(), "x-cf-account": accountId.trim() } });
/** Tests the key in .env.local. */
export const verifyEnv = async () => {
  const res = await fetch("/api/cloudflare/verify", { method: "POST" });
  const d = (await res.json()) as Ok<VerifyResult> | Bad;
  if (!d.ok) throw new CfError(d.kind, d.message);
  return d;
};

/* ---------------------------------------------------------------- voice */

export async function transcribeChunk(wav: Blob, seconds: number, language: "en" | "bn", prompt: string, signal?: AbortSignal): Promise<Word[]> {
  const first = settings.get().whisper;
  const order: WhisperKey[] = first === "turbo" ? ["turbo", "base"] : ["base", "turbo"];
  let last: unknown;
  for (const key of order) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const cost = whisperNeurons(key, seconds);
      reserve(cost);
      try {
        const r = await call<{ words: Word[] }>(`transcribe?model=${key}&lang=${language}`, { method: "POST", body: wav, headers: { "Content-Type": "audio/wav", "x-prompt": encodeURIComponent(prompt.slice(0, 220)) } }, signal);
        recordUsage("voice", cost);
        return r.words;
      } catch (e) {
        last = e;
        if (!(e instanceof CfError)) throw e;
        if (e.kind === "busy" || e.kind === "timeout") {
          await wait(1500 * (attempt + 1), signal);
          continue;
        }
        if (e.kind === "model" || e.kind === "bad") break;
        throw e;
      }
    }
  }
  throw last;
}
export const whisperLabel = () => WHISPER[settings.get().whisper].label;

/* ----------------------------------------------------------------- text */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
export interface ChatResult {
  text: string;
  model: string;
  neurons: number;
}

/** Models that just turned us away, and when to try them first again. */
const resting = new Map<string, number>();

/** Your chosen model first, then lighter ones when it is busy, retired, or too expensive for what is left today. */
export function modelOrder(now = Date.now()): string[] {
  const all = LLM_MODELS.map((m) => m.id);
  const chosen = all.includes(settings.get().llm) ? settings.get().llm : all[0];
  const fallbacks = ["@cf/meta/llama-3.1-8b-instruct-fp8", "@cf/google/gemma-4-26b-a4b-it", "@cf/meta/llama-3.1-8b-instruct-fp8-fast"];
  const order = [chosen, ...fallbacks.filter((m) => m !== chosen)];
  const tired = (m: string) => (resting.get(m) ?? 0) > now;
  return [...order.filter((m) => !tired(m)), ...order.filter(tired)];
}

export async function chat(o: { messages: ChatMessage[]; maxTokens: number; kind: UsageKind; schema?: object; temperature?: number; signal?: AbortSignal }): Promise<ChatResult> {
  if (!hasKey()) throw new CfError("no-key", "No Cloudflare key is set.");
  const tokensIn = estimateTokens(o.messages.map((m) => m.content).join("\n")) + 40;
  let last: unknown = null;
  for (const model of modelOrder()) {
    const worst = llmNeurons(model, tokensIn, o.maxTokens);
    if (settings.get().freeLock && worst > neuronsLeft()) {
      last ??= new CfError("budget", "This could go past today's free Neurons.");
      continue;
    }
    let schema = o.schema;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await call<{ text: string; tokensIn: number | null; tokensOut: number | null }>(
          "llm",
          { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: o.messages, maxTokens: o.maxTokens, temperature: o.temperature ?? 0.6, schema }) },
          o.signal,
        );
        const neurons = llmNeurons(model, r.tokensIn ?? tokensIn, r.tokensOut ?? estimateTokens(r.text));
        recordUsage(o.kind, neurons);
        if (!r.text.trim()) {
          last = new CfError("bad", "The model sent an empty answer.");
          break;
        }
        return { text: r.text, model, neurons };
      } catch (e) {
        last = e;
        if (!(e instanceof CfError)) throw e;
        if (["auth", "quota", "no-key", "network", "blocked", "slow"].includes(e.kind)) throw e;
        // JSON Mode sometimes cannot satisfy the schema. Plain text plus our own repair usually can.
        if (e.kind === "bad" && schema) {
          schema = undefined;
          continue;
        }
        if (e.kind === "busy" && attempt === 0) {
          await wait(1200, o.signal);
          continue;
        }
        if (["busy", "timeout", "model"].includes(e.kind)) resting.set(model, Date.now() + 90_000);
        break;
      }
    }
  }
  throw last ?? new CfError("busy", "No model was available.");
}

/* -------------------------------------------------------------- pictures */

export const IMAGE_COST = imageNeurons(4);
export async function generateImage(prompt: string, signal?: AbortSignal): Promise<Blob> {
  reserve(IMAGE_COST);
  const r = await call<{ image: string }>("image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, steps: 4 }) }, signal);
  recordUsage("image", IMAGE_COST);
  const bin = atob(r.image);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const png = bytes[0] === 0x89 && bytes[1] === 0x50;
  return new Blob([bytes], { type: png ? "image/png" : "image/jpeg" });
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const t = setTimeout(res, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      rej(new DOMException("Aborted", "AbortError"));
    });
  });
