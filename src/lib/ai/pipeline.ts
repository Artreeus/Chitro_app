import { alignBySilence, alignScript, phrasesOf, timeFromScript, type AlignResult, type Phrase } from "../audio/align";
import { WHISPER_RATE, detectSpeech, encodeWav, planChunks, toMono16k } from "../audio/analyze";
import { loadVoice } from "../audio/mix";
import { chat, transcribeChunk } from "../cloudflare/client";
import { CfError } from "../cloudflare/errors";
import { estimateTokens, llmNeurons, whisperNeurons } from "../cloudflare/models";
import { settings } from "../cloudflare/store";
import { toBnDigits } from "../format";
import type { Scene, VideoProject, Word } from "../schema";
import { offlineStoryboard } from "./offline";
import { CAPTION_SCHEMA, STORYBOARD_SCHEMA, captionMessages, repairMessages, sceneMessages, storyboardMessages, type Platform } from "./prompt";
import { extractJson, fitTimeline, scenesFromJson, type Note } from "./scenes";
import { getTheme } from "../themes/registry";

export type StepId = "prepare" | "listen" | "align" | "design" | "check";
export interface Progress {
  step: StepId;
  done: number;
  total: number;
}
type Report = (p: Progress) => void;

const timingKey = (p: VideoProject) => `${p.audioId ?? "none"}|${p.script.trim()}`;

export interface TimingResult extends Pick<VideoProject, "words" | "duration" | "heard" | "heardFor" | "timedFor"> {
  matched: number;
  method: AlignResult["method"];
}

/** Word times for a project. Whisper runs only when there is a recording it has not heard yet. */
export async function timeWords(p: VideoProject, o: { ai: boolean; onProgress?: Report; signal?: AbortSignal }): Promise<TimingResult> {
  const report = o.onProgress ?? (() => {});
  const keep = { heard: p.heard, heardFor: p.heardFor, timedFor: timingKey(p) };
  report({ step: "prepare", done: 0, total: 1 });
  if (!p.audioId) {
    const { words, duration } = timeFromScript(p.script);
    report({ step: "align", done: 1, total: 1 });
    return { ...keep, words, duration, matched: 1, method: "script" };
  }
  const voice = await loadVoice(p.audioId);
  if (!voice) throw new Error("The recording for this project is missing. Add it again in step 1.");
  const mono = await toMono16k(voice);
  const speech = detectSpeech(mono);
  report({ step: "prepare", done: 1, total: 1 });

  let heard: Word[] = p.heardFor === p.audioId ? p.heard : [];
  let heardFor = p.heardFor === p.audioId ? p.heardFor : "";
  if (!heardFor && o.ai) {
    const chunks = planChunks(mono, speech);
    const live = chunks.filter((c) => c.speech);
    heard = [];
    let done = 0;
    report({ step: "listen", done, total: live.length });
    for (const c of live) {
      o.signal?.throwIfAborted();
      const wav = encodeWav(mono.subarray(Math.floor(c.start * WHISPER_RATE), Math.ceil(c.end * WHISPER_RATE)));
      const words = await transcribeChunk(wav, c.end - c.start, p.language, nearby(p.script, c.start / voice.duration), o.signal);
      heard.push(...words.map((w) => ({ text: w.text, start: w.start + c.start, end: Math.min(w.end + c.start, c.end) })));
      report({ step: "listen", done: ++done, total: live.length });
    }
    heardFor = p.audioId;
  }
  report({ step: "align", done: 0, total: 1 });
  const r: AlignResult = heard.length ? alignScript(p.script, heard, voice.duration, speech) : { words: alignBySilence(p.script, voice.duration, speech), matched: 0, method: "silence" };
  report({ step: "align", done: 1, total: 1 });
  return { words: r.words, duration: voice.duration, heard, heardFor, timedFor: timingKey(p), matched: r.matched, method: r.method };
}

/** The part of the script spoken around this point. It nudges Whisper towards the right spelling. */
function nearby(script: string, at: number): string {
  const words = script.split(/\s+/);
  const i = Math.max(0, Math.floor(words.length * at) - 3);
  return words.slice(i, i + 28).join(" ");
}

export const timingIsFresh = (p: VideoProject) => p.words.length > 0 && p.timedFor === timingKey(p);

/** Turns a recording into text for people who have no script yet. */
export async function scriptFromAudio(p: VideoProject, onProgress: Report, signal?: AbortSignal): Promise<Pick<VideoProject, "script" | "heard" | "heardFor">> {
  const t = await timeWords({ ...p, script: "" }, { ai: true, onProgress, signal });
  if (!t.heard.length) throw new Error("No speech was found in this recording.");
  return { script: t.heard.map((w) => w.text).join(" "), heard: t.heard, heardFor: t.heardFor };
}

/* ---------------------------------------------------------- storyboard */

interface Part {
  phrases: Phrase[];
  from: number;
  to: number;
}
/** Long videos go out in parts of about a minute, so answers stay complete and accurate. */
function splitParts(words: Word[], duration: number): Part[] {
  const phrases = phrasesOf(words);
  const count = Math.max(1, Math.round(duration / 65));
  const parts: Part[] = [];
  let cur: Phrase[] = [];
  phrases.forEach((ph, i) => {
    cur.push(ph);
    if (parts.length < count - 1 && ph.end >= ((parts.length + 1) * duration) / count && i < phrases.length - 1) {
      parts.push({ phrases: cur, from: 0, to: 0 });
      cur = [];
    }
  });
  if (cur.length) parts.push({ phrases: cur, from: 0, to: 0 });
  return parts.map((p, i) => ({ ...p, from: i ? p.phrases[0].start : 0, to: parts[i + 1]?.phrases[0].start ?? duration }));
}
const answerRoom = (p: VideoProject, sec: number) => Math.min(4096, Math.round((sec / 3.4 + 2) * (p.language === "bn" ? 300 : 165)) + 160);

export interface StoryboardResult {
  scenes: Scene[];
  notes: Note[];
  models: string[];
}

export async function designScenes(p: VideoProject, o: { onProgress?: Report; signal?: AbortSignal }): Promise<StoryboardResult> {
  const parts = splitParts(p.words, p.duration);
  const scenes: Scene[] = [];
  const notes: Note[] = [];
  const models = new Set<string>();
  o.onProgress?.({ step: "design", done: 0, total: parts.length });
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const messages = storyboardMessages({ project: p, phrases: part.phrases, from: part.from, to: part.to, part: i, parts: parts.length });
    const window = { start: part.from, end: part.to };
    let ask = messages;
    let got: Scene[] | null = null;
    for (let attempt = 0; attempt < 2 && !got; attempt++) {
      const r = await chat({ messages: ask, maxTokens: answerRoom(p, part.to - part.from), kind: "scenes", schema: STORYBOARD_SCHEMA, temperature: attempt ? 0.3 : 0.6, signal: o.signal });
      models.add(r.model);
      try {
        const s = scenesFromJson(extractJson(r.text), { duration: p.duration, words: p.words, window });
        got = s.scenes.map((x) => ({ ...x, start: Math.min(Math.max(x.start, part.from), part.to - 0.2) }));
        notes.push(...s.notes);
      } catch (e) {
        ask = repairMessages(messages, r.text, e instanceof Error ? e.message : "The JSON was not valid.");
      }
    }
    if (!got) {
      notes.push({ en: `Part ${i + 1} came back unreadable twice, so the offline storyboard filled it in.`, bn: `অংশ ${toBnDigits(i + 1)} দুবার ভুলভাবে এসেছে, তাই অফলাইন স্টোরিবোর্ড দিয়ে পূরণ করা হয়েছে।` });
      got = offlineStoryboard(p.words, p.duration, getTheme(p.themeId).motion.cut).filter((s) => s.start >= part.from - 0.05 && s.start < part.to);
    }
    scenes.push(...got);
    o.onProgress?.({ step: "design", done: i + 1, total: parts.length });
  }
  o.onProgress?.({ step: "check", done: 0, total: 1 });
  const fitted = fitTimeline(scenes, p.duration, p.words);
  if (!fitted.length) throw new Error("No scenes were made. Try again.");
  o.onProgress?.({ step: "check", done: 1, total: 1 });
  return { scenes: fitted, notes, models: [...models] };
}

export async function redesignScene(p: VideoProject, scene: Scene, signal?: AbortSignal): Promise<Scene> {
  const said = p.words.filter((w) => w.start >= scene.start - 0.05 && w.start < scene.end).map((w) => w.text).join(" ");
  const first = sceneMessages(p, scene, said);
  let ask = first;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await chat({ messages: ask, maxTokens: p.language === "bn" ? 700 : 420, kind: "scenes", schema: STORYBOARD_SCHEMA, temperature: 0.9, signal });
    try {
      const raw = extractJson(r.text) as Record<string, unknown>;
      const list = Array.isArray(raw) || "scenes" in raw ? raw : { scenes: [raw] };
      const [next] = scenesFromJson(list, { duration: p.duration, words: p.words, window: scene }).scenes;
      return { ...next, id: scene.id, start: scene.start, end: scene.end, imageId: scene.imageId, imageMode: scene.imageMode };
    } catch (e) {
      ask = repairMessages(first, r.text, e instanceof Error ? e.message : "The JSON was not valid.");
    }
  }
  throw new CfError("bad", "The model did not send a usable scene. Try again.");
}

/** Rough cost of a full run, shown before anything is sent. */
export function estimateRun(p: VideoProject): { listen: number; design: number; total: number } {
  const words = timingIsFresh(p) ? { words: p.words, duration: p.duration } : timeFromScript(p.script);
  const duration = p.audioId ? p.duration : words.duration;
  const listen = p.audioId && p.heardFor !== p.audioId ? whisperNeurons(settings.get().whisper, duration) : 0;
  const parts = Math.max(1, Math.round(duration / 65));
  const tokensIn = estimateTokens(p.script) * 1.4 + parts * 900;
  const tokensOut = answerRoom(p, duration / parts) * parts * 0.6;
  const design = llmNeurons(settings.get().llm, tokensIn, tokensOut);
  return { listen, design, total: listen + design };
}

/* ------------------------------------------------------- social captions */

export interface SocialPost {
  title: string;
  caption: string;
  hashtags: string[];
  source: "ai" | "offline";
}

export async function writePost(p: VideoProject, platform: Platform, signal?: AbortSignal): Promise<SocialPost> {
  const r = await chat({ messages: captionMessages(p, platform), maxTokens: p.language === "bn" ? 1100 : 600, kind: "caption", schema: CAPTION_SCHEMA, temperature: 0.7, signal });
  const j = extractJson(r.text) as { title?: unknown; caption?: unknown; hashtags?: unknown };
  const tags = Array.isArray(j.hashtags) ? j.hashtags : String(j.hashtags ?? "").split(/[\s,]+/);
  const caption = String(j.caption ?? "").trim();
  if (!caption) throw new Error("The model sent an empty caption. Try again.");
  return { title: String(j.title ?? p.name).trim(), caption, hashtags: cleanTags(tags.map(String)), source: "ai" };
}

const cleanTags = (tags: string[]) => [...new Set(tags.map((t) => t.replace(/^#+/, "").replace(/[^\p{L}\p{M}\p{N}_]/gu, "")).filter((t) => t.length > 1).map((t) => `#${t}`))].slice(0, 15);

/** A plain post made from the video's own words. Always free. */
export function offlinePost(p: VideoProject, platform: Platform): SocialPost {
  const bn = p.language === "bn";
  const said = p.script.split(/(?<=[.!?।…]["'”’)]*)\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  const title = p.scenes[0]?.headline || p.name || said[0] || "";
  const take = platform === "tiktok" ? 1 : platform === "facebook" ? 4 : 3;
  const ask = bn ? "আপনার কী মনে হয়? কমেন্টে লিখুন।" : "What do you think? Tell us in the comments.";
  const body = said.slice(0, take).join(platform === "facebook" ? "\n\n" : "\n");
  const keys = p.scenes.map((s) => s.highlight).filter(Boolean).map((h) => h.split(/\s+/).map((w) => (bn ? w : w[0]?.toUpperCase() + w.slice(1))).join(bn ? "_" : ""));
  const base = { facebook: ["Reels"], instagram: ["Reels", "Explore"], youtube: ["Shorts"], tiktok: ["ForYou"] }[platform];
  return { title, caption: platform === "tiktok" ? body : `${body}\n\n${ask}`, hashtags: cleanTags([...keys.slice(0, 7), ...(bn ? ["বাংলা"] : []), ...base]), source: "offline" };
}
