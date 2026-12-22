"use client";
import { create } from "zustand";
import { projectThumb } from "../export/still";
import { SceneSchema, uid, type Scene, type VideoProject } from "../schema";
import { keepVersion, saveProject } from "../storage/db";

type Patch = Partial<VideoProject> | ((p: VideoProject) => Partial<VideoProject>);

interface StudioState {
  project: VideoProject | null;
  selected: string | null;
  past: VideoProject[];
  future: VideoProject[];
  saved: "saved" | "saving" | "error";
  /** Another browser tab saved this video after we opened it. */
  elsewhere: boolean;
  open: (p: VideoProject) => void;
  close: () => void;
  /** Edits with the same tag in quick succession become one undo step. */
  update: (patch: Patch, tag?: string) => void;
  updateScene: (id: string, patch: Partial<Scene>, tag?: string) => void;
  select: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
}

let lastTag = "";
let lastAt = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let keptAt = 0;
const KEEP_EVERY = 4 * 60_000;
const tab = uid("tab");
const wire = typeof window === "undefined" || !("BroadcastChannel" in window) ? null : new BroadcastChannel("chitro");

export const useStudio = create<StudioState>((set, get) => {
  const queueSave = () => {
    if (timer) clearTimeout(timer);
    set({ saved: "saving" });
    timer = setTimeout(() => void flush(), 700);
  };
  const flush = async () => {
    timer = null;
    const p = get().project;
    if (!p) return;
    try {
      await saveProject(p);
      set({ saved: "saved" });
      wire?.postMessage({ tab, id: p.id });
      if (Date.now() - keptAt > KEEP_EVERY) {
        keptAt = Date.now();
        await keepVersion(p, "auto");
      }
      const thumb = await projectThumb(p);
      if (thumb) await saveProject(get().project?.id === p.id ? get().project! : p, thumb);
    } catch {
      set({ saved: "error" });
    }
  };
  if (typeof window !== "undefined")
    window.addEventListener("pagehide", () => {
      if (timer) void flush();
    });
  wire?.addEventListener("message", (e: MessageEvent<{ tab: string; id: string }>) => {
    if (e.data.tab !== tab && e.data.id === get().project?.id) set({ elsewhere: true });
  });
  return {
    project: null,
    selected: null,
    past: [],
    future: [],
    saved: "saved",
    elsewhere: false,
    open: (p) => {
      keptAt = Date.now();
      void keepVersion(p, "opened").catch(() => {});
      set({ project: p, selected: p.scenes[0]?.id ?? null, past: [], future: [], saved: "saved", elsewhere: false });
    },
    close: () => {
      if (timer) {
        clearTimeout(timer);
        void flush();
      }
      set({ project: null, selected: null, past: [], future: [] });
    },
    update: (patch, tag) => {
      const p = get().project;
      if (!p) return;
      const next = { ...p, ...(typeof patch === "function" ? patch(p) : patch), updatedAt: Date.now() };
      const now = Date.now();
      const merge = !!tag && tag === lastTag && now - lastAt < 900;
      lastTag = tag ?? "";
      lastAt = now;
      set((s) => ({ project: next, past: merge ? s.past : [...s.past, p].slice(-80), future: [] }));
      queueSave();
    },
    updateScene: (id, patch, tag) =>
      get().update((p) => ({ scenes: p.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) }), tag ? `${id}:${tag}` : undefined),
    select: (id) => set({ selected: id }),
    undo: () => {
      const { past, project, future } = get();
      const prev = past[past.length - 1];
      if (!prev || !project) return;
      lastTag = "";
      set({ project: { ...prev, step: project.step }, past: past.slice(0, -1), future: [project, ...future].slice(0, 80) });
      queueSave();
    },
    redo: () => {
      const { past, project, future } = get();
      const next = future[0];
      if (!next || !project) return;
      lastTag = "";
      set({ project: { ...next, step: project.step }, past: [...past, project], future: future.slice(1) });
      queueSave();
    },
  };
});

/* --------------------------------------------------- timeline edits */

export const MIN_SCENE = 0.6;

/** Moves the cut between scene i-1 and scene i. Neighbours give and take the time, so there is never a gap. */
export function moveCut(scenes: Scene[], i: number, t: number): Scene[] {
  if (i <= 0 || i >= scenes.length) return scenes;
  const at = Math.round(Math.max(scenes[i - 1].start + MIN_SCENE, Math.min(scenes[i].end - MIN_SCENE, t)) * 1000) / 1000;
  return scenes.map((s, k) => (k === i - 1 ? { ...s, end: at } : k === i ? { ...s, start: at } : s));
}

export function splitScene(scenes: Scene[], t: number): { scenes: Scene[]; id: string } | null {
  const i = scenes.findIndex((s) => t > s.start + MIN_SCENE && t < s.end - MIN_SCENE);
  if (i < 0) return null;
  const at = Math.round(t * 1000) / 1000;
  const right = SceneSchema.parse({ ...scenes[i], id: uid("sc"), start: at });
  // Only the second half decides where the story goes.
  return { scenes: [...scenes.slice(0, i), { ...scenes[i], end: at, goto: [], next: "" }, right, ...scenes.slice(i + 1)], id: right.id };
}

/** A new title scene right after this one. It takes half of this scene's time, because the voice does not get any longer. */
export function addScene(scenes: Scene[], id: string, headline: string): { scenes: Scene[]; id: string } | null {
  const s = scenes.find((x) => x.id === id);
  const r = s && splitScene(scenes, (s.start + s.end) / 2);
  if (!r) return null;
  return {
    id: r.id,
    scenes: r.scenes.map((x) => {
      // The answers of a choice stay with it. Where the scene led to is now where the new one leads.
      if (x.id === id) return { ...x, goto: s.goto };
      return x.id === r.id ? SceneSchema.parse({ id: x.id, start: x.start, end: x.end, transition: x.transition, layout: "hero-title", headline, next: s.next }) : x;
    }),
  };
}

/** Removes a scene and gives its time to the scene before it, or after it for the first one. */
export function removeScene(scenes: Scene[], id: string): Scene[] {
  const i = scenes.findIndex((s) => s.id === id);
  if (i < 0 || scenes.length < 2) return scenes;
  const out = scenes.filter((s) => s.id !== id);
  if (i === 0) out[0] = { ...out[0], start: 0 };
  else out[i - 1] = { ...out[i - 1], end: scenes[i].end };
  return out;
}

/** Trades the content of two scenes. The times stay, because the voice does. */
export function swapScenes(scenes: Scene[], a: number, b: number): Scene[] {
  const x = scenes[a];
  const y = scenes[b];
  if (!x || !y) return scenes;
  const at = (content: Scene, slot: Scene): Scene => ({ ...content, id: slot.id, start: slot.start, end: slot.end });
  // The ids stay with their place in time, so links follow the content to its new place.
  const ref = (id: string) => (id === x.id ? y.id : id === y.id ? x.id : id);
  return scenes.map((s, i) => (i === a ? at(y, x) : i === b ? at(x, y) : s)).map((s) => (s.goto.length || s.next ? { ...s, goto: s.goto.map(ref), next: ref(s.next) } : s));
}
