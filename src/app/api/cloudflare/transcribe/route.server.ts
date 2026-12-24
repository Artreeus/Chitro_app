import { WHISPER, type WhisperKey } from "@/lib/cloudflare/models";
import { fail, readBody, relay, runModel, withKey } from "@/lib/cloudflare/server";

export const dynamic = "force-dynamic";
const MAX_BYTES = 4 * 1024 * 1024;

interface RawWord {
  word?: string;
  start?: number;
  end?: number;
}
interface WhisperOut {
  text?: string;
  words?: RawWord[];
  segments?: { start?: number; end?: number; text?: string; words?: RawWord[] }[];
}

/** Base64 needs no escaping, so it is put in as it is. Free hosting counts every millisecond of work. */
const withSound = (sound: Uint8Array<ArrayBuffer>, rest: object) => `{"audio":"${Buffer.from(sound.buffer, sound.byteOffset, sound.byteLength).toString("base64")}",${JSON.stringify(rest).slice(1)}`;

/** One short WAV chunk in, timed words out. Times are relative to the chunk. */
export const POST = (req: Request) => withKey(req, async (cred) => {
  const url = new URL(req.url);
  const key: WhisperKey = url.searchParams.get("model") === "base" ? "base" : "turbo";
  const language = url.searchParams.get("lang") === "bn" ? "bn" : "en";
  const body = await readBody(req, MAX_BYTES);
  if (!body) return fail("bad", "This audio chunk is too large.", 413);
  if (!body.length) return fail("bad", "The audio chunk was empty.");
  let prompt = "";
  try {
    prompt = decodeURIComponent(req.headers.get("x-prompt") ?? "").slice(0, 400);
  } catch {
    /* a prompt is only a hint */
  }
  const r =
    key === "turbo"
      ? await runModel(WHISPER.turbo.id, cred, withSound(body, { task: "transcribe", language, condition_on_previous_text: false, ...(prompt ? { initial_prompt: prompt } : {}) }), "application/json", 90_000)
      : await runModel(WHISPER.base.id, cred, body, "application/octet-stream", 90_000);
  if (!r.ok) return relay(r);

  const out = (r.result ?? {}) as WhisperOut;
  const direct = out.words?.length ? out.words : (out.segments?.flatMap((s) => s.words ?? []) ?? []);
  let words = direct
    .map((w) => ({ text: String(w.word ?? "").trim(), start: Number(w.start), end: Number(w.end) }))
    .filter((w) => w.text && Number.isFinite(w.start) && Number.isFinite(w.end));
  if (!words.length && out.segments?.length) {
    // Only sentence times came back, so share each one between its words.
    words = out.segments.flatMap((s) => {
      const parts = String(s.text ?? "").trim().split(/\s+/).filter(Boolean);
      const a = Number(s.start) || 0;
      const len = Math.max(0.05, (Number(s.end) || a) - a) / Math.max(1, parts.length);
      return parts.map((text, i) => ({ text, start: a + i * len, end: a + (i + 1) * len }));
    });
  }
  return Response.json({ ok: true, text: out.text ?? "", words });
});
