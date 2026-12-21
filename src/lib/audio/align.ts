import type { Word } from "../schema";

/** A stretch of audio that contains speech. */
export interface SpeechSpan {
  start: number;
  end: number;
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const ONLY_PUNCT = /^[\p{P}\p{S}]+$/u;

/** Splits a script into the exact words that will be shown. Loose punctuation joins the word before it. */
export function tokenizeScript(script: string): string[] {
  const out: string[] = [];
  for (const raw of script.normalize("NFC").split(/\s+/)) {
    if (!raw) continue;
    if (ONLY_PUNCT.test(raw) && out.length) out[out.length - 1] += /^[।,.!?;:…]+$/.test(raw) ? raw : ` ${raw}`;
    else out.push(raw);
  }
  return out;
}

export function normalizeWord(w: string): string {
  return w
    .normalize("NFC")
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[\p{P}\p{S}\s\u200b-\u200d]/gu, "");
}

/** "75%" is written with three signs but spoken as six syllables. */
function numberWeight(word: string): number {
  const digits = word.match(/[\d০-৯]/g)?.length ?? 0;
  if (!digits) return 0;
  const said = [0, 1.3, 3.4, 4.6, 5.2][digits] ?? digits * 1.4;
  return said + (/[%$৳€£]/.test(word) ? 2 : 0);
}

/** Rough spoken length in syllables. Conjuncts count once. */
export function weightOf(word: string): number {
  const w = normalizeWord(word);
  if (!w) return 0.5;
  if (/[\u0980-\u09FF]/.test(w)) {
    const letters = w.replace(/\u09cd[\u0995-\u09b9\u09dc-\u09df]/g, "").match(/[\u0985-\u0994\u0995-\u09b9\u09dc-\u09df]/g)?.length ?? 1;
    return Math.max(1, letters * 0.8 + numberWeight(word));
  }
  const vowels = w.replace(/e$/, "").match(/[aeiouy]+/g)?.length ?? 0;
  return Math.max(1, vowels + numberWeight(word));
}

const pauseAfter = (w: string) => (/[.!?।…]["'”’)]*$/.test(w) ? 0.42 : /[,;:—–]$/.test(w) ? 0.2 : 0);

/* ----------------------------------------------------------- voiced time */

class VoiceClock {
  private spans: SpeechSpan[];
  constructor(spans: SpeechSpan[], duration: number) {
    this.spans = spans.length ? spans : [{ start: 0, end: duration }];
  }
  /** Seconds of speech before time t. */
  voiced(t: number): number {
    let n = 0;
    for (const s of this.spans) {
      if (t <= s.start) break;
      n += Math.min(t, s.end) - s.start;
    }
    return n;
  }
  /** The moment by which `v` seconds of speech have passed. */
  at(v: number, preferNext = false): number {
    let n = 0;
    for (const s of this.spans) {
      const len = s.end - s.start;
      if (v < n + len || (!preferNext && v <= n + len)) return s.start + Math.max(0, v - n);
      n += len;
    }
    return this.spans[this.spans.length - 1].end;
  }
}

/** Shares a time window between words by spoken length, skipping the silences inside it. */
function distribute(tokens: string[], t0: number, t1: number, clock: VoiceClock): Word[] {
  const weights = tokens.map(weightOf);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const v0 = clock.voiced(t0);
  const v1 = clock.voiced(t1);
  const useVoice = v1 - v0 > (t1 - t0) * 0.25;
  let acc = 0;
  return tokens.map((text, i) => {
    const a = acc / total;
    acc += weights[i];
    const b = acc / total;
    if (!useVoice) return { text, start: t0 + (t1 - t0) * a, end: t0 + (t1 - t0) * b };
    const start = Math.min(t1, Math.max(t0, clock.at(v0 + (v1 - v0) * a, true)));
    const end = Math.min(t1, Math.max(start + 0.02, clock.at(v0 + (v1 - v0) * b)));
    return { text, start, end };
  });
}

/* ------------------------------------------------------------- no Whisper */

/**
 * Times a script against a recording using only where the speech is. Commas and full stops are
 * matched to the pauses in the recording, all at once, so one early mistake cannot push the rest
 * out of step. Between two matched pauses, words share the voiced time by spoken length.
 */
export function alignBySilence(script: string, duration: number, speech: SpeechSpan[]): Word[] {
  const tokens = tokenizeScript(script);
  if (!tokens.length || duration <= 0) return [];
  const spans = speech.length ? speech : [{ start: 0, end: duration }];
  const clock = new VoiceClock(spans, duration);
  const first = spans[0].start;
  const last = spans[spans.length - 1].end;
  const out: Word[] = [];
  let from = 0;
  let t = first;
  for (const m of matchPauses(tokens, spans)) {
    out.push(...distribute(tokens.slice(from, m.token + 1), t, m.from, clock));
    from = m.token + 1;
    t = m.to;
  }
  out.push(...distribute(tokens.slice(from), t, last, clock));
  return tidy(out, duration);
}

interface PauseMatch {
  /** The word the pause comes after. */
  token: number;
  from: number;
  to: number;
}

/** Finds the pairing of punctuation and pauses that keeps the speaking pace most even. */
function matchPauses(tokens: string[], spans: SpeechSpan[]): PauseMatch[] {
  // Each mark: which word it follows, how much speech comes before it, and whether it ends a sentence.
  const marks: { token: number; w: number; stop: boolean }[] = [];
  let w = 0;
  tokens.forEach((tk, i) => {
    w += weightOf(tk);
    const p = pauseAfter(tk);
    if (p && i < tokens.length - 1) marks.push({ token: i, w, stop: p > 0.3 });
  });
  const gaps: { from: number; to: number; len: number; v: number }[] = [];
  let v = 0;
  for (let i = 0; i < spans.length - 1; i++) {
    v += spans[i].end - spans[i].start;
    gaps.push({ from: spans[i].end, to: spans[i + 1].start, len: spans[i + 1].start - spans[i].end, v });
  }
  v += spans[spans.length - 1].end - spans[spans.length - 1].start;
  if (!marks.length || !gaps.length) return [];
  const rate = v / w;
  const M = marks.length;
  const G = gaps.length;
  // Running costs of leaving marks or long pauses unmatched.
  const skipMark = [0];
  marks.forEach((m) => skipMark.push(skipMark[skipMark.length - 1] + (m.stop ? 3 : 0.35)));
  const skipGap = [0];
  gaps.forEach((g) => skipGap.push(skipGap[skipGap.length - 1] + 2.2 * Math.min(1, Math.max(0, (g.len - 0.22) / 0.5))));
  const pace = (voiced: number, weight: number) => {
    const want = weight * rate;
    const sd = 0.2 * Math.sqrt(want) + 0.05;
    return (voiced - want) ** 2 / (2 * sd * sd);
  };
  const reward = (m: { stop: boolean }, g: { len: number }) => (m.stop ? 1.6 * Math.min(1, g.len / 0.5) : 0.7 * Math.min(1, g.len / 0.28));
  const band = Math.min(40, 3 + v * 0.15);
  const cost: Float64Array[] = marks.map(() => new Float64Array(G).fill(Infinity));
  const back: Int32Array[] = marks.map(() => new Int32Array(G).fill(-1));
  let bestEnd = pace(v, w) + skipMark[M] + skipGap[G];
  let end = -1;
  for (let j = 0; j < M; j++) {
    for (let k = 0; k < G; k++) {
      if (Math.abs(gaps[k].v - marks[j].w * rate) > band) continue;
      let c = pace(gaps[k].v, marks[j].w) + skipMark[j] + skipGap[k];
      let b = -1;
      for (let pj = j - 1; pj >= Math.max(0, j - 8); pj--) {
        const dw = marks[j].w - marks[pj].w;
        const far = dw * rate * 2.5 + 2;
        for (let pk = k - 1; pk >= 0; pk--) {
          const dv = gaps[k].v - gaps[pk].v;
          if (dv > far) break;
          const before = cost[pj][pk];
          if (before === Infinity) continue;
          const x = before + pace(dv, dw) + skipMark[j] - skipMark[pj + 1] + skipGap[k] - skipGap[pk + 1];
          if (x < c) {
            c = x;
            b = pj * G + pk;
          }
        }
      }
      cost[j][k] = c - reward(marks[j], gaps[k]);
      back[j][k] = b;
      const total = cost[j][k] + pace(v - gaps[k].v, w - marks[j].w) + skipMark[M] - skipMark[j + 1] + skipGap[G] - skipGap[k + 1];
      if (total < bestEnd) {
        bestEnd = total;
        end = j * G + k;
      }
    }
  }
  const out: PauseMatch[] = [];
  for (let at = end; at >= 0; at = back[Math.floor(at / G)][at % G]) out.push({ token: marks[Math.floor(at / G)].token, from: gaps[at % G].from, to: gaps[at % G].to });
  return out.reverse();
}

/** Natural reading pace when there is no recording at all. */
export function timeFromScript(script: string): { words: Word[]; duration: number } {
  let t = 0.35;
  const words = tokenizeScript(script).map((text) => {
    const len = Math.max(0.17, weightOf(text) * (/[\u0980-\u09FF]/.test(text) ? 0.17 : 0.195));
    const w = { text, start: t, end: t + len };
    t += len + 0.035 + pauseAfter(text);
    return w;
  });
  return { words, duration: words.length ? Math.round((words[words.length - 1].end + 0.9) * 100) / 100 : 0 };
}

/* ---------------------------------------------------------- with Whisper */

export function similarity(a: string, b: string): number {
  if (a === b) return a ? 1 : 0;
  const n = a.length;
  const m = b.length;
  if (!n || !m || Math.min(n, m) / Math.max(n, m) < 0.4) return 0;
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[m] / Math.max(n, m);
}

/** Global sequence alignment. Returns, for each script word, the heard word it matches or -1. */
function matchWords(script: string[], heard: string[]): { index: number; sim: number }[] {
  const n = script.length;
  const m = heard.length;
  const GAP = -0.4;
  const dir = new Uint8Array((n + 1) * (m + 1));
  const at = (i: number, j: number) => i * (m + 1) + j;
  const band = n * m > 4_000_000 ? Math.max(300, Math.abs(n - m) + 200) : Infinity;
  let prev = new Float32Array(m + 1);
  for (let j = 1; j <= m; j++) {
    prev[j] = j * GAP;
    dir[at(0, j)] = 2;
  }
  const memo = new Map<string, number>();
  const sim = (a: string, b: string) => {
    const k = `${a}|${b}`;
    let v = memo.get(k);
    if (v === undefined) memo.set(k, (v = similarity(a, b)));
    return v;
  };
  for (let i = 1; i <= n; i++) {
    const cur = new Float32Array(m + 1).fill(-1e9);
    cur[0] = i * GAP;
    dir[at(i, 0)] = 1;
    const mid = (i * m) / n;
    for (let j = 1; j <= m; j++) {
      if (Math.abs(j - mid) > band) continue;
      const s = sim(script[i - 1], heard[j - 1]);
      const diag = prev[j - 1] + (s >= 0.5 ? s * 2 : -0.7);
      const up = prev[j] + GAP;
      const left = cur[j - 1] + GAP;
      if (diag >= up && diag >= left) {
        cur[j] = diag;
        dir[at(i, j)] = 0;
      } else if (up >= left) {
        cur[j] = up;
        dir[at(i, j)] = 1;
      } else {
        cur[j] = left;
        dir[at(i, j)] = 2;
      }
    }
    prev = cur;
  }
  const out = script.map(() => ({ index: -1, sim: 0 }));
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const d = dir[at(i, j)];
    if (d === 0) {
      const s = sim(script[i - 1], heard[j - 1]);
      if (s >= 0.5) out[i - 1] = { index: j - 1, sim: s };
      i--;
      j--;
    } else if (d === 1) i--;
    else j--;
  }
  return out;
}

export interface AlignResult {
  words: Word[];
  /** Share of script words found in what Whisper heard, 0 to 1. */
  matched: number;
  method: "whisper" | "silence" | "script";
}

/**
 * Puts Whisper's timing under the user's own words. Spelling and punctuation always come from the
 * script; Whisper only supplies the clock. Words it misheard are timed between their neighbours.
 */
export function alignScript(script: string, heard: Word[], duration: number, speech: SpeechSpan[]): AlignResult {
  const tokens = tokenizeScript(script);
  if (!tokens.length) return { words: tidy(heard, duration), matched: 1, method: "whisper" };
  const clean = heard
    .filter((h) => normalizeWord(h.text) && Number.isFinite(h.start) && Number.isFinite(h.end))
    .sort((a, b) => a.start - b.start);
  if (!clean.length) return { words: alignBySilence(script, duration, speech), matched: 0, method: "silence" };
  const match = matchWords(tokens.map(normalizeWord), clean.map((h) => normalizeWord(h.text)));
  const matched = match.filter((x) => x.index >= 0).length / tokens.length;
  if (matched < 0.15) return { words: alignBySilence(script, duration, speech), matched, method: "silence" };

  const spans = speech.length ? speech : [{ start: 0, end: duration }];
  const clock = new VoiceClock(spans, duration);
  const anchor: (Word | null)[] = tokens.map((text, i) => {
    const m = match[i];
    if (m.index < 0) return null;
    const h = clean[m.index];
    return { text, start: h.start, end: Math.max(h.end, h.start + 0.04) };
  });
  // An unmatched run needs breathing room. If there is none, give up the weaker anchor beside it.
  const MIN = 0.07;
  for (let i = 0; i < tokens.length; i++) {
    if (anchor[i]) continue;
    let a = i;
    let b = i;
    while (b + 1 < tokens.length && !anchor[b + 1]) b++;
    for (;;) {
      const t0 = a > 0 ? anchor[a - 1]!.end : spans[0].start;
      const t1 = b + 1 < tokens.length ? anchor[b + 1]!.start : Math.max(spans[spans.length - 1].end, t0 + 0.1);
      if (t1 - t0 >= MIN * (b - a + 1) || (a === 0 && b === tokens.length - 1)) {
        distribute(tokens.slice(a, b + 1), t0, t1, clock).forEach((w, k) => (anchor[a + k] = w));
        break;
      }
      const l = a > 0 ? match[a - 1].sim : Infinity;
      const r = b + 1 < tokens.length ? match[b + 1].sim : Infinity;
      if (l <= r) a--;
      else b++;
      anchor[l <= r ? a : b] = null;
      while (a > 0 && !anchor[a - 1]) a--;
      while (b + 1 < tokens.length && !anchor[b + 1]) b++;
    }
    i = b;
  }
  return { words: tidy(anchor.filter((w): w is Word => !!w), duration), matched, method: "whisper" };
}

/** Makes times increase, never overlap, and stay inside the recording. */
export function tidy(words: Word[], duration: number): Word[] {
  let t = 0;
  const out = words.map((w) => {
    const start = Math.min(Math.max(t, w.start), Math.max(0, duration - 0.02));
    const end = Math.min(Math.max(start + 0.02, w.end), Math.max(duration, start + 0.02));
    t = start + 0.01;
    return { text: w.text.trim(), start, end };
  });
  for (let i = 0; i < out.length - 1; i++) if (out[i].end > out[i + 1].start) out[i].end = Math.max(out[i].start + 0.01, out[i + 1].start);
  return out.map((w) => ({ text: w.text, start: Math.round(w.start * 1000) / 1000, end: Math.round(w.end * 1000) / 1000 }));
}

/* ------------------------------------------------------------ phrases */

export interface Phrase {
  start: number;
  end: number;
  text: string;
}

/** Sentence-sized pieces with their times. This is what the language model sees. */
export function phrasesOf(words: Word[], maxSec = 6): Phrase[] {
  const out: Phrase[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ start: cur[0].start, end: cur[cur.length - 1].end, text: cur.map((w) => w.text).join(" ") });
    cur = [];
  };
  words.forEach((w, i) => {
    cur.push(w);
    const len = w.end - cur[0].start;
    const gap = (words[i + 1]?.start ?? Infinity) - w.end;
    if (/[.!?।…]["'”’)]*$/.test(w.text) || gap > 0.7 || (len > maxSec * 0.6 && /[,;:—]$/.test(w.text)) || len >= maxSec) flush();
  });
  flush();
  return out;
}
