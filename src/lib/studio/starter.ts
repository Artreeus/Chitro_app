"use client";
import type { Aspect } from "../schema";

/** What the next new video begins with, handed over from another page. Kept out of the address bar. */
export interface Start {
  text?: string;
  /** Skip the first steps and open the editor on a ready storyboard. */
  go?: boolean;
  themeId?: string;
  aspect?: Aspect;
  language?: "en" | "bn";
  audio?: File;
}
/** What the studio gets. After a full page load the voice has to be fetched back, so it may take a moment. */
export interface Started extends Omit<Start, "audio"> {
  audio?: File | Promise<File | undefined>;
}

/*
 * Moving between pages normally keeps memory. Without the internet it is a full page load, so a copy
 * waits in this tab's own storage as well, and a voice file waits in the browser's cache.
 */
const KEY = "chitro.start";
const VOICE = "/starting-voice";
let next: Start | null = null;

async function voice(name: string): Promise<File | undefined> {
  const shelf = await caches.open("starting-voice");
  const kept = await shelf.match(VOICE);
  void shelf.delete(VOICE);
  return kept ? new File([await kept.blob()], name) : undefined;
}

export const starter = {
  async give(s: Start): Promise<void> {
    next = s;
    const { audio, ...rest } = s;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...rest, voice: audio?.name }));
      if (audio) await (await caches.open("starting-voice")).put(VOICE, new Response(audio));
    } catch {
      // Storage may be full or blocked. The copy in memory still works while there is a connection.
    }
  },
  take(): Started | null {
    let kept: string | null = null;
    try {
      kept = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch {}
    const s = next;
    next = null;
    if (s) {
      if (s.audio) void globalThis.caches?.delete("starting-voice");
      return s;
    }
    if (!kept) return null;
    const { voice: name, ...rest } = JSON.parse(kept) as Omit<Start, "audio"> & { voice?: string };
    return { ...rest, audio: name ? voice(name).catch(() => undefined) : undefined };
  },
};
