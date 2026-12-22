"use client";
import { useEffect, type RefObject } from "react";
import { create } from "zustand";
import type { Scene, VideoProject } from "../schema";

/* What the editor is showing, and the links between the picture and the fields beside it. */

export type BenchTab = "scene" | "look" | "captions" | "sound";
export const useBench = create<{
  tab: BenchTab;
  /** The field to put the cursor in, once its panel is on screen, and the words to select there. */
  want: { field: string; words?: string } | null;
  /** The exact timeline instead of the simple row of scenes. */
  exact: boolean;
  /** Has clicked words in a picture before, so it need not be explained any more. */
  knows: boolean;
}>(() => ({ tab: "scene", want: null, exact: kept("chitro.exact"), knows: kept("chitro.knows") }));

function kept(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function keep(key: string, on: boolean): void {
  try {
    if (on) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    // Without storage it is simply asked again next time.
  }
}

export const bench = {
  tab: (tab: BenchTab) => useBench.setState({ tab }),
  edit: (field: string, tab: BenchTab = "scene", words?: string) => useBench.setState({ tab, want: { field, words } }),
  exact: (exact: boolean) => {
    keep("chitro.exact", exact);
    useBench.setState({ exact });
  },
  learned: () => {
    if (useBench.getState().knows) return;
    keep("chitro.knows", true);
    useBench.setState({ knows: true });
  },
};

/** Words clicked in the picture arrive in a panel as the name of their field. */
export function useWanted(box: RefObject<HTMLElement | null>): void {
  const want = useBench((b) => b.want);
  useEffect(() => {
    if (!want) return;
    useBench.setState({ want: null });
    const find = (name: string) => box.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${name}"]`);
    const el = find(want.field) ?? find("headline");
    if (!el) return;
    const show = () => el.scrollIntoView({ block: "center", behavior: "smooth" });
    const go = (tries: number) => {
      el.focus({ preventScroll: true });
      // What was folded away takes the cursor only after the browser has laid it out, and that takes a few frames.
      if (document.activeElement !== el) return void (tries && requestAnimationFrame(() => go(tries - 1)));
      const at = want.words ? el.value.indexOf(want.words) : -1;
      if (at >= 0) el.setSelectionRange(at, at + want.words!.length);
      else if (!want.words) el.select();
      show();
    };
    const fold = el.closest("details");
    if (fold && !fold.open) {
      fold.open = true;
      // Its place is only final once the fold has finished opening.
      setTimeout(show, 480);
    }
    go(60);
  }, [want, box]);
}

const plain = (s: string) => s.toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");

/** Which field of a scene some drawn words come from. Themes may change their case, and numbers count up. */
export function fieldOf(s: Scene, raw: string): string | null {
  const r = plain(raw);
  if (!r) return null;
  const c = s.comparison;
  const all: [string, string | undefined][] = [
    ["headline", s.headline],
    ["subtitle", s.subtitle],
    ...s.items.map((x, i): [string, string] => [`item.${i}`, x]),
    ...s.details.map((x, i): [string, string] => [`detail.${i}`, x]),
    ["stat", s.stat?.value],
    ["stat.label", s.stat?.label],
    ["button", s.button],
    ["attribution", s.attribution],
    ...s.messages.map((x, i): [string, string] => [`message.${i}`, x.text]),
    ...s.bars.map((x, i): [string, string] => [`bar.${i}`, x.label]),
    ["left", c?.leftTitle],
    ["right", c?.rightTitle],
    ...(c?.leftItems ?? []).map((x, i): [string, string] => [`left.${i}`, x]),
    ...(c?.rightItems ?? []).map((x, i): [string, string] => [`right.${i}`, x]),
  ];
  const known = all.map(([k, v]) => [k, plain(v ?? "")] as const).filter(([, v]) => v);
  const same = known.find(([, v]) => v === r);
  if (same) return same[0];
  const part = r.length > 1 ? known.find(([, v]) => v.length > 1 && (v.includes(r) || r.includes(v))) : undefined;
  if (part) return part[0];
  if (/^\D{0,2}[\d০-৯]/.test(raw.trim())) return s.stat ? "stat" : s.bars.length ? "bar.0" : null;
  return null;
}

/**
 * One scene as a video of its own, for thumbnails. The scenes before it are squeezed to nothing
 * instead of removed, because some themes give every scene in turn its own colours. The result is
 * the same object until something in it changes, so a thumbnail is only drawn again when it must be.
 */
export function sceneClip(p: VideoProject, i: number): VideoProject {
  const s = p.scenes[i];
  const key = JSON.stringify([i, p.themeId, p.aspect, p.language, p.options]);
  const old = clips.get(s);
  if (old?.key === key) return old.clip;
  const clip = clipOf(p, i, s);
  clips.set(s, { key, clip });
  return clip;
}
const clips = new WeakMap<Scene, { key: string; clip: VideoProject }>();

export function clipOf(p: VideoProject, i: number, s: Scene): VideoProject {
  const len = s.end - s.start;
  return {
    ...p,
    id: `${p.id}-${s.id}`,
    words: [],
    envelope: [],
    duration: len,
    scenes: [...p.scenes.slice(0, i).map((x) => ({ ...x, start: 0, end: 0.001 })), { ...s, start: 0, end: len, transition: "cut" as const, layout: s.layout === "kinetic-text" ? ("hero-title" as const) : s.layout }],
    options: { ...p.options, captions: false, progressBar: false, waveform: false },
  };
}
