import type { FontSpec } from "../themes/types";
import { fontEpoch } from "./fonts";
import type { Ctx } from "./math";

const BENGALI = /[\u0980-\u09FF]/;
export const hasBengali = (s: string) => BENGALI.test(s);

export const CAPTION_FONT: FontSpec = {
  latin: "Inter", latinWeight: 700, bengali: "Hind Siliguri", bengaliWeight: 700,
  tracking: -0.01, upper: false, leading: 1.2, scale: 1,
};

/** One run, one face. Choosing per word keeps a Latin-only weight from being faked onto Bangla. */
export function fontString(text: string, spec: FontSpec, size: number): string {
  return hasBengali(text)
    ? `${spec.bengaliWeight} ${size}px "${spec.bengali}", "Hind Siliguri", "Noto Sans Bengali", sans-serif`
    : `${spec.latinWeight} ${size * spec.scale}px "${spec.latin}", "${spec.bengali}", sans-serif`;
}

export function display(text: string, spec: FontSpec): string {
  return spec.upper && !hasBengali(text) ? text.toUpperCase() : text;
}

export function setFont(ctx: Ctx, text: string, spec: FontSpec, size: number): void {
  ctx.font = fontString(text, spec, size);
  const px = hasBengali(text) || !spec.tracking ? 0 : spec.tracking * size * spec.scale;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${px.toFixed(2)}px`;
}

/** Bangla vowel signs sit above and below the line, so it needs more room than Latin. */
export function leading(text: string, spec: FontSpec): number {
  return hasBengali(text) ? Math.max(1.3, spec.leading * 1.18) : spec.leading;
}

export function measure(ctx: Ctx, text: string, spec: FontSpec, size: number): number {
  setFont(ctx, text, spec, size);
  return ctx.measureText(text).width;
}

/* ----------------------------------------------------------------- graphemes */

type Seg = { segment: string };
let segmenter: { segment(s: string): Iterable<Seg> } | null = null;

/**
 * Splits text into units that are safe to reveal one at a time. Conjuncts such as ক্ষ or স্ত্রী
 * stay whole: a cluster ending in a hasanta is joined to the letter that follows it.
 */
export function graphemes(text: string): string[] {
  let parts: string[];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    segmenter ??= new Intl.Segmenter("bn", { granularity: "grapheme" });
    parts = Array.from(segmenter.segment(text), (s) => s.segment);
  } else {
    parts = text.match(/[\s\S][\u0300-\u036f\u0981-\u0983\u09bc\u09be-\u09cd\u09d7\u200c\u200d]*/gu) ?? [];
  }
  const out: string[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && /\u09cd[\u200c\u200d]?$/.test(prev) && BENGALI.test(p)) out[out.length - 1] = prev + p;
    else out.push(p);
  }
  return out;
}

/* ------------------------------------------------------------------- layout */

export interface Token {
  text: string;
  x: number;
  w: number;
  line: number;
  index: number;
}
export interface TextLayout {
  size: number;
  lineHeight: number;
  lines: { width: number; tokens: Token[] }[];
  width: number;
  height: number;
}

const cache = new Map<string, TextLayout>();
let cacheEpoch = -1;

interface Gaps {
  /** Words inside a filled highlight. The gaps beside them grow so the fill never touches its neighbours. */
  on: Set<number>;
  pad: number;
  scale: number;
}

function wrap(ctx: Ctx, words: string[], spec: FontSpec, size: number, maxWidth: number, lead: number, gaps: Gaps): TextLayout {
  // A Bangla line takes its word gap from the Bangla face. Mono and pixel Latin faces have very wide spaces.
  const bangla = words.some(hasBengali);
  const space = (bangla ? measure(ctx, "ক ক", spec, size) - 2 * measure(ctx, "ক", spec, size) : measure(ctx, " ", spec, size)) * gaps.scale || size * 0.25;
  const lines: TextLayout["lines"] = [];
  let cur: Token[] = [];
  let x = 0;
  const flush = () => {
    if (!cur.length) return;
    const last = cur[cur.length - 1];
    lines.push({ width: last.x + last.w, tokens: cur });
    cur = [];
    x = 0;
  };
  words.forEach((word, index) => {
    const w = measure(ctx, word, spec, size);
    if (cur.length && gaps.on.has(index) !== gaps.on.has(index - 1)) x += gaps.pad * size;
    if (cur.length && x + w > maxWidth) flush();
    cur.push({ text: word, x, w, line: lines.length, index });
    x += w + space;
  });
  flush();
  return {
    size,
    lineHeight: size * lead,
    lines,
    width: lines.reduce((m, l) => Math.max(m, l.width), 0),
    height: lines.length * size * lead,
  };
}

/** Moves a lonely last word up a line by narrowing the wrap width a little. */
function balance(ctx: Ctx, words: string[], spec: FontSpec, base: TextLayout, maxWidth: number, lead: number, gaps: Gaps): TextLayout {
  if (base.lines.length < 2 || words.length < 3) return base;
  let lo = maxWidth * 0.5;
  let hi = maxWidth;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    const t = wrap(ctx, words, spec, base.size, mid, lead, gaps);
    if (t.lines.length <= base.lines.length && t.width <= maxWidth) hi = mid;
    else lo = mid;
  }
  return wrap(ctx, words, spec, base.size, hi, lead, gaps);
}

export interface FitOptions {
  maxWidth: number;
  maxHeight: number;
  max: number;
  min: number;
  maxLines?: number;
  /** Phrase that will sit in a filled highlight, and the extra room beside it in em. */
  emphasis?: string;
  emphasisPad?: number;
  /** Multiplies the space between words. */
  spacing?: number;
}

/** Finds the largest size at which the whole text fits the box, then balances the lines. */
export function fitText(ctx: Ctx, raw: string, spec: FontSpec, o: FitOptions): TextLayout {
  if (cacheEpoch !== fontEpoch()) {
    cache.clear();
    cacheEpoch = fontEpoch();
  }
  const text = display(raw.trim().replace(/\s+/g, " "), spec);
  const key = [text, spec.latin, spec.latinWeight, spec.bengali, spec.bengaliWeight, o.maxWidth | 0, o.maxHeight | 0, o.max | 0, o.min | 0, o.maxLines ?? 0, o.emphasisPad ? o.emphasis : "", o.emphasisPad ?? 0, o.spacing ?? 1].join("|");
  const hit = cache.get(key);
  if (hit) return hit;

  const words = text ? text.split(" ") : [];
  const lead = leading(text, spec);
  const gaps: Gaps = { on: o.emphasis && o.emphasisPad ? highlightRange(words, o.emphasis) : new Set(), pad: o.emphasisPad ?? 0, scale: o.spacing ?? 1 };
  const fits = (l: TextLayout) => l.height <= o.maxHeight && l.width <= o.maxWidth + 0.5 && (!o.maxLines || l.lines.length <= o.maxLines);
  let lo = Math.floor(o.min);
  let hi = Math.floor(o.max);
  let best = wrap(ctx, words, spec, lo, o.maxWidth, lead, gaps);
  if (!fits(best)) {
    // Too much text for the smallest allowed size: shrink below it rather than overflow the frame.
    hi = lo;
    lo = 14;
    best = wrap(ctx, words, spec, lo, o.maxWidth, lead, gaps);
  }
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const l = wrap(ctx, words, spec, mid, o.maxWidth, lead, gaps);
    if (fits(l)) {
      best = l;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  const result = balance(ctx, words, spec, best, o.maxWidth, lead, gaps);
  if (cache.size > 3000) cache.clear();
  cache.set(key, result);
  return result;
}

/** Baseline offset that centres letters optically inside their line box. */
export function baseline(text: string, spec: FontSpec, size: number, lineHeight: number): number {
  return lineHeight / 2 + (hasBengali(text) ? size * 0.27 : size * spec.scale * 0.355);
}

/* ---------------------------------------------------------------- highlight */

const strip = (s: string) => s.toLowerCase().replace(/[\p{P}\p{S}]/gu, "").normalize("NFC");

/** Finds the words of `phrase` in the token list. Tolerates punctuation and Bangla suffixes. */
export function highlightRange(tokens: string[], phrase: string): Set<number> {
  const want = phrase.split(/\s+/).map(strip).filter(Boolean);
  if (!want.length) return new Set();
  const have = tokens.map(strip);
  const same = (a: string, b: string) => a === b || (b.length >= 3 && a.startsWith(b));
  for (let i = 0; i + want.length <= have.length; i++) {
    if (want.every((w, j) => same(have[i + j], w))) return new Set(want.map((_, j) => i + j));
  }
  const single = have.findIndex((h) => want.some((w) => w.length >= 3 && same(h, w)));
  return single >= 0 ? new Set([single]) : new Set();
}

/** Counts a number up while keeping its prefix, suffix, separators, decimals and digit script. */
export function countUp(value: string, p: number): string {
  if (p >= 1) return value;
  const bn = /[০-৯]/.test(value);
  const latin = value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const m = /\d[\d,]*(?:\.\d+)?/.exec(latin);
  if (!m) return value;
  const target = Number(m[0].replace(/,/g, ""));
  const decimals = m[0].split(".")[1]?.length ?? 0;
  // Counting towards a date would show wrong years on the way, so a year stands still.
  const isYear = !m[0].includes(",") && !decimals && target >= 1000 && target <= 2100 && latin.trim().replace(/s$/, "") === m[0];
  if (isYear) return value;
  const now = target * p;
  let shown = now.toFixed(decimals);
  if (m[0].includes(",")) {
    const [int, dec] = shown.split(".");
    // Follow the grouping that was typed: 1,00,000 (lakh) or 100,000.
    const lakh = /\d,\d{2},\d{3}/.test(m[0]);
    shown = Number(int).toLocaleString(lakh ? "en-IN" : "en-US") + (dec ? `.${dec}` : "");
  }
  const out = latin.slice(0, m.index) + shown + latin.slice(m.index + m[0].length);
  return bn ? out.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : out;
}
