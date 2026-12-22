import { cuesFor, answerTime } from "../renderer/cues";
import { clamp, ease, rnd, span } from "../renderer/math";
import type { LayoutKind, Scene, VideoProject } from "../schema";

/**
 * A video can be watched, or played. While it is played, scenes that ask something wait for the
 * viewer. This file holds what one viewing remembers, and the rules for when a scene waits.
 */
export type HitKind = "pick" | "flip" | "slide" | "link" | "spin" | "turn";

/** A place on the frame that reacts to a tap, in full-size pixels. */
export interface Hit {
  kind: HitKind;
  index: number;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Play {
  /** Seconds since the start, still running while the story waits. Backdrops follow it. */
  clock: number;
  /** What was chosen in each scene, and when on that clock. */
  picks: Record<string, { index: number; at: number }>;
  /** When each card of a scene was last turned. Positive shows its back, negative its front again. */
  flips: Record<string, Record<number, number>>;
  /** Where the line of a before-and-after picture stands, from 0 to 1. */
  slides: Record<string, number>;
  /** Where a ring of cards or a cube was, where it is heading, and since when. Counted in cards. */
  turns: Record<string, { from: number; to: number; at: number }>;
  right: number;
  asked: number;
  /** The scene we came from, when the story jumped. */
  from: string | null;
  /** Filled by the painters on every frame. */
  hits: Hit[];
}

export const newPlay = (clock = 0): Play => ({ clock, picks: {}, flips: {}, slides: {}, turns: {}, right: 0, asked: 0, from: null, hits: [] });

/** Scenes that wait for the viewer. */
export const WAITING: readonly LayoutKind[] = ["quiz", "choice", "flip-cards", "before-after", "wheel", "gift-box", "carousel", "cube"];
/** Scenes whose button can open a web page. */
export const LINKED: readonly LayoutKind[] = ["cta", "price-card"];

export const choicesOf = (s: Scene) => s.items.filter(Boolean).slice(0, 4);
export const cardsOf = (s: Scene) => s.items.map((front, i) => ({ front, back: s.details[i] ?? "" })).filter((c) => c.front).slice(0, 4);

/** What a wheel can stop at. */
export const wedgesOf = (s: Scene) => s.items.filter(Boolean).slice(0, 6);
/** The cards of a ring, or the sides of a cube, with the words below each title. */
export const panelsOf = (s: Scene) =>
  s.items.map((title, i) => ({ title, more: s.details[i] ?? "", i })).filter((c) => c.title).slice(0, s.layout === "cube" ? 4 : 6);
/** A ring needs enough cards to be round and a cube has four sides, so short lists go around more than once. */
export function sidesOf(s: Scene): number {
  const n = panelsOf(s).length;
  return s.layout === "cube" ? 4 : n > 4 ? n : n * 2;
}
/** Scenes that end with a surprise. */
export const SURPRISES: readonly LayoutKind[] = ["wheel", "gift-box"];
/** What a wheel or a row of boxes shows when nobody is there to touch it: the marked item, or always the same one. */
export function landsOn(s: Scene): number {
  const n = s.layout === "wheel" ? wedgesOf(s).length : choicesOf(s).length;
  if (s.answer >= 0 && s.answer < n) return s.answer;
  let h = 7;
  for (const c of s.items.join("|")) h = (h * 31 + c.codePointAt(0)!) % 99991;
  return h % Math.max(1, n);
}
/** What the wheel gives this time. Chance comes from the very moment it was touched. */
export const byChance = (s: Scene, clock: number) => Math.min(wedgesOf(s).length - 1, Math.floor(rnd(Math.floor(clock * 1000) + 17, Math.round(s.start * 10)) * wedgesOf(s).length));

/** How long a wheel turns, in seconds. */
export const SPIN = 3.5;
/** How far a turn has come after `s` seconds, from 0 to 1: pulled back a little, then fast, then slower and slower. */
export const spun = (s: number) => (s <= 0 ? 0 : s < 0.25 ? -0.008 * Math.sin((Math.PI / 2) * (s / 0.25)) : -0.008 + 1.008 * (1 - (1 - clamp((s - 0.25) / (SPIN - 0.25))) ** 3));

/** Something in this scene reacts to the viewer. */
export function isInteractive(s: Scene): boolean {
  if (s.layout === "quiz" || s.layout === "choice") return choicesOf(s).length > 1;
  if (s.layout === "flip-cards") return cardsOf(s).length > 0;
  if (s.layout === "before-after") return true;
  if (s.layout === "wheel") return wedgesOf(s).length > 1;
  if (s.layout === "gift-box") return choicesOf(s).length > 0;
  if (s.layout === "carousel") return panelsOf(s).length > 1;
  if (s.layout === "cube") return panelsOf(s).length > 0;
  return LINKED.includes(s.layout) && !!safeUrl(s.url);
}
export const isPlayable = (p: Pick<VideoProject, "scenes">) => p.scenes.some(isInteractive);

/** Only web, mail and phone links may leave a video. */
export function safeUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  if (/^(mailto|tel):[^\s]+$/i.test(s)) return s;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.href : "";
  } catch {
    return "";
  }
}

const itemDelay = (dur: number, n: number, i: number) => 0.55 + i * Math.min(0.16, (dur * 0.5) / n);

/** When choices arrive, when they are all there, and when the right one lights up. Seconds into the scene. */
export function quizTimes(s: Scene, words: VideoProject["words"], dur: number): { at: number[]; ready: number; reveal: number } {
  const items = choicesOf(s);
  const at = cuesFor(s, words, items) ?? items.map((_, i) => itemDelay(dur, items.length, i));
  const ready = Math.max(0, ...at) + 0.4;
  if (s.answer < 0 || s.answer >= items.length) return { at, ready, reveal: Infinity };
  // The answer lights up as the voice says it, and stays on screen for at least a second.
  const said = answerTime(s, words, items[s.answer], ready + 0.35);
  return { at, ready, reveal: Math.max(ready + 0.35, Math.min(said ?? dur * 0.7, dur - 1.1)) };
}

/** Which card faces the viewer, and how far the ring is on its way to the next. The voice turns it until a hand does. */
export function facing(s: Scene, words: VideoProject["words"], lt: number, play?: Play): number {
  const hand = play?.turns[s.id];
  if (hand) return hand.to + (hand.from - hand.to) * Math.exp(-9 * Math.max(0, play!.clock - hand.at));
  const cards = panelsOf(s);
  const dur = s.end - s.start;
  const said = cuesFor(s, words, cards.map((c) => c.title));
  const first = 1.1;
  // It comes around once at the start, then goes from card to card.
  let pos = -1.4 * (1 - ease.outExpo(span(lt, 0.1, 1.3)));
  for (let i = 1; i < cards.length; i++) pos += ease.inOutCubic(span(lt, Math.max(first, (said?.[i] ?? first + (i * Math.max(0.6, dur - first - 0.7)) / cards.length) - 0.25), 0.75));
  return pos;
}

/** The moment in the scene at which the story stops and waits, or null when it never does. */
export function holdTime(s: Scene, words: VideoProject["words"]): number | null {
  if (!isInteractive(s) || !WAITING.includes(s.layout)) return null;
  const dur = s.end - s.start;
  const late = Math.max(dur * 0.6, dur - 0.35);
  if (s.layout !== "quiz") return late;
  const { reveal } = quizTimes(s, words, dur);
  // A quiz stops just before the voice gives the answer away.
  return Number.isFinite(reveal) ? clamp(reveal - 0.2, 0.3, late) : late;
}

/** What the last wheel or box gave. A plain video names what it is about to show, or has just shown. */
function prizeFor(s: Scene, p: VideoProject, play?: Play): string {
  const all = p.scenes.filter((x) => SURPRISES.includes(x.layout) && isInteractive(x));
  const name = (x: Scene, i: number) => (x.layout === "wheel" ? wedgesOf(x) : choicesOf(x))[i] ?? "";
  if (play) {
    const last = all.filter((x) => play.picks[x.id]).sort((a, b) => play.picks[b.id].at - play.picks[a.id].at)[0];
    if (last) return name(last, play.picks[last.id].index);
  } else {
    const last = all.findLast((x) => x.start < s.start) ?? all[0];
    if (last) return name(last, landsOn(last));
  }
  return p.language === "bn" ? "একটি চমক" : "a surprise";
}

/** Fills in {score}, {total} and {prize}. A plain video shows a full score. */
export function withScore(s: Scene, p: VideoProject, play?: Play): Scene {
  if (!/\{(score|total|prize)\}/.test(s.headline + s.subtitle + s.highlight + (s.stat?.value ?? ""))) return s;
  const total = p.scenes.filter((x) => x.layout === "quiz" && x.answer >= 0).length;
  const n = (v: number) => (p.language === "bn" ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const score = play ? play.right : total;
  const prize = prizeFor(s, p, play);
  const key = `${score}|${total}|${p.language}|${prize}`;
  const known = filled.get(s);
  if (known?.key === key) return known.scene;
  const put = (t: string) => t.replaceAll("{score}", n(score)).replaceAll("{total}", n(total)).replaceAll("{prize}", prize);
  const scene = { ...s, headline: put(s.headline), subtitle: put(s.subtitle), highlight: put(s.highlight), stat: s.stat && { ...s.stat, value: put(s.stat.value) } };
  filled.set(s, { key, scene });
  return scene;
}
const filled = new WeakMap<Scene, { key: string; scene: Scene }>();
