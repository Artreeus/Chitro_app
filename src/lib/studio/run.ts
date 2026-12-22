"use client";
import { create } from "zustand";
import { offlineStoryboard } from "../ai/offline";
import { designScenes, redesignScene, scriptFromAudio, timeWords, timingIsFresh, type Progress, type StepId, type TimingResult } from "../ai/pipeline";
import { extractJson, fitTimeline, scenesFromJson, type Note } from "../ai/scenes";
import { envelopeOf, decodeAudio, toMono16k } from "../audio/analyze";
import { CfError, explain } from "../cloudflare/errors";
import type { Scene, VideoProject } from "../schema";
import { keepVersion, putAudio } from "../storage/db";
import { useStudio } from "./store";
import { getTheme } from "../themes/registry";

type RunKind = "ai" | "offline" | "json" | "retime" | "script";

interface RunState {
  kind: RunKind | null;
  running: boolean;
  progress: Partial<Record<StepId, { done: number; total: number }>>;
  current: StepId | null;
  error: Note | null;
  notes: Note[];
  models: string[];
  /** How much of the script Whisper recognised, 0 to 1. */
  matched: number | null;
  method: TimingResult["method"] | null;
  /** The scene being redesigned on its own. */
  scene: string | null;
}
const idle: RunState = { kind: null, running: false, progress: {}, current: null, error: null, notes: [], models: [], matched: null, method: null, scene: null };
export const useRun = create<RunState>(() => idle);

let ctrl: AbortController | null = null;
const live = () => useStudio.getState().project;
const report = (p: Progress) => useRun.setState((s) => ({ current: p.step, progress: { ...s.progress, [p.step]: { done: p.done, total: p.total } } }));

/** Runs one job at a time and turns every failure into a message people can act on. */
async function job(kind: RunKind, work: (p: VideoProject, signal: AbortSignal) => Promise<void>): Promise<boolean> {
  const p = live();
  if (!p || useRun.getState().running) return false;
  const mine = (ctrl = new AbortController());
  useRun.setState((s) => ({ ...idle, matched: s.matched, method: s.method, kind, running: true }));
  try {
    await work(p, mine.signal);
    return !mine.signal.aborted;
  } catch (e) {
    if (!mine.signal.aborted) useRun.setState({ error: explain(e) });
    return false;
  } finally {
    if (ctrl === mine) {
      ctrl = null;
      useRun.setState({ running: false, current: null });
    }
  }
}

/** Saves a change only if the same project is still open. */
function commit(id: string, patch: Partial<VideoProject>): VideoProject {
  const p = live();
  if (p?.id !== id) throw new DOMException("The project was closed.", "AbortError");
  useStudio.getState().update(patch);
  return live()!;
}

async function ensureTiming(p: VideoProject, ai: boolean, signal: AbortSignal): Promise<VideoProject> {
  const listen = ai && !!p.audioId && p.heardFor !== p.audioId;
  if (timingIsFresh(p) && !listen) return p;
  let t: TimingResult;
  try {
    t = await timeWords(p, { ai, onProgress: report, signal });
  } catch (e) {
    if (!(e instanceof CfError) || !["busy", "model", "timeout", "bad"].includes(e.kind)) throw e;
    t = await timeWords(p, { ai: false, onProgress: report, signal });
    useRun.setState((s) => ({ notes: [...s.notes, { en: "Whisper was not available, so word times come from the pauses in your recording.", bn: "Whisper পাওয়া যায়নি, তাই রেকর্ডিংয়ের বিরতি দেখে শব্দের সময় ঠিক করা হয়েছে।" }] }));
  }
  signal.throwIfAborted();
  const { matched, method, ...patch } = t;
  useRun.setState({ matched, method });
  return commit(p.id, patch);
}

const titleOf = (p: VideoProject, scenes: Scene[]) => p.name || (scenes[0]?.headline || p.script.trim().split(/\s+/).slice(0, 7).join(" ")).slice(0, 80);
const firstSelected = (scenes: Scene[]) => useStudio.getState().select(scenes[0]?.id ?? null);

/** Pictures survive a new storyboard when a scene still starts at the same moment. */
const keepImages = (next: Scene[], old: Scene[]) =>
  next.map((s) => {
    const was = s.imageId ? null : old.find((o) => o.imageId && Math.abs(o.start - s.start) < 0.25);
    return was ? { ...s, imageId: was.imageId, imageMode: was.imageMode } : s;
  });

function finish(p: VideoProject, scenes: Scene[], step: number): void {
  const kept = keepImages(scenes, p.scenes);
  // The storyboard being replaced stays in the history.
  if (p.scenes.length) void keepVersion(p, "redesign").catch(() => {});
  commit(p.id, { scenes: kept, name: titleOf(p, kept), step });
  firstSelected(kept);
}

export const run = {
  cancel(): void {
    ctrl?.abort();
  },
  clear(): void {
    ctrl?.abort();
    useRun.setState(idle);
  },
  /** One click: listen, align, design, check. */
  ai: () =>
    job("ai", async (start, signal) => {
      const p = await ensureTiming(start, true, signal);
      const r = await designScenes(p, { onProgress: report, signal });
      signal.throwIfAborted();
      useRun.setState((s) => ({ notes: [...s.notes, ...r.notes], models: r.models }));
      finish(p, r.scenes, 3);
    }),
  offline: (listen: boolean, step = 3) =>
    job("offline", async (start, signal) => {
      const p = await ensureTiming(start, listen, signal);
      finish(p, offlineStoryboard(p.words, p.duration, getTheme(p.themeId).motion.cut), step);
    }),
  /** Word times only, needed before the AI Chat Mode prompt can be written. */
  timing: (listen: boolean) =>
    job("retime", async (start, signal) => {
      await ensureTiming(start, listen, signal);
    }),
  json: (text: string, step: number) =>
    job("json", async (start, signal) => {
      const p = await ensureTiming(start, false, signal);
      const r = scenesFromJson(extractJson(text), { duration: p.duration, words: p.words });
      useRun.setState({ notes: r.notes });
      finish(p, r.scenes, step);
    }),
  /** After a script or voice change: new word times, same scenes. */
  retime: () =>
    job("retime", async (start, signal) => {
      const before = start.scenes.at(-1)?.end ?? start.duration;
      const p = await ensureTiming({ ...start, timedFor: "" }, false, signal);
      const k = before > 0 ? p.duration / before : 1;
      commit(p.id, { scenes: fitTimeline(p.scenes.map((s) => ({ ...s, start: s.start * k, end: s.end * k })), p.duration, p.words) });
    }),
  script: () =>
    job("script", async (p, signal) => {
      commit(p.id, await scriptFromAudio(p, report, signal));
    }),
  async redesign(scene: Scene): Promise<void> {
    const p = live();
    if (!p || useRun.getState().scene) return;
    useRun.setState({ scene: scene.id, error: null });
    try {
      const next = await redesignScene(p, scene);
      const now = live();
      const at = now?.scenes.find((s) => s.id === scene.id);
      if (now?.id === p.id && at) useStudio.getState().updateScene(scene.id, { ...next, start: at.start, end: at.end });
    } finally {
      useRun.setState({ scene: null });
    }
  },
};

export const MAX_MINUTES = 20;

/** Reads a recording, measures it and attaches it to the open project. The video gets its name from its words, not from the file. */
export async function attachVoice(blob: Blob, name: string): Promise<void> {
  const p = live();
  if (!p) return;
  const buffer = await decodeAudio(blob);
  if (buffer.duration < 0.8) throw new Error("This recording is too short.");
  if (buffer.duration > MAX_MINUTES * 60) throw new Error("Recordings can be up to 20 minutes long.");
  const envelope = envelopeOf(await toMono16k(buffer));
  const audioId = await putAudio(blob, name, buffer.duration);
  commit(p.id, { audioId, duration: buffer.duration, envelope, heard: [], heardFor: "" });
  useRun.setState({ matched: null, method: null });
}
