import { sentenceClip } from "@/lib/demos";
import { newPlay, type Play } from "@/lib/play/state";
import type { ImageMap } from "@/lib/renderer/env";
import { TAU, clamp, ease, lerp, rnd, span, type Ctx } from "@/lib/renderer/math";
import { renderFrame } from "@/lib/renderer/renderFrame";
import { graphemes } from "@/lib/renderer/text";
import { DIMENSIONS, SceneSchema, blankProject, type Aspect, type LayoutKind, type VideoProject } from "@/lib/schema";
import { getTheme } from "@/lib/themes/registry";

/**
 * The film about Chitro, thirty seconds long. Every frame is computed here, and everything on the
 * posters is drawn by the same code that draws people's own videos.
 * Two beats a second. All cuts sit on a beat, and `score.ts` plays to the same times.
 */
export const LENGTH = 30;
export const FPS = 30;
export type Lang = "en" | "bn";
export interface Film {
  W: number;
  H: number;
  lang: Lang;
  site: string;
}

export const PALETTE = { ink: "#041e19", deep: "#021511", lime: "#e2f46c", fog: "#f4f7f5", mist: "#a9c3ba", line: "#1f5a4c", coral: "#ff8f73" };
const C = PALETTE;
export const FACE = '"Anek Bangla Variable"';

export const COPY = {
  en: {
    say: "Tea first. Then the world.",
    looks: "54 looks",
    voice: ["Say it out loud.", "Every word lands on time."],
    bangla: "Bangla, set the way it is written",
    play: "Videos that answer back",
    price: "$0",
    free: ["No watermark", "No sign-up", "Nothing to pay"],
    end: "Type something. Watch it move.",
    foot: "Free motion graphics studio. English + বাংলা",
    quiz: { headline: "Which planet is the biggest?", highlight: "biggest", items: ["Mars", "Jupiter", "Venus"] },
    cards: { headline: "Tap a card", highlight: "card", items: ["What is a photon?", "Why is the sky blue?", "How fast is light?"], details: ["The smallest piece of light", "Air scatters blue the most", "300,000 km a second"] },
  },
  bn: {
    say: "আগে চা। তারপর দুনিয়া।",
    looks: "৫৪টি লুক",
    voice: ["মুখে বলুন।", "প্রতিটি শব্দ আসে ঠিক সময়ে।"],
    bangla: "বাংলা, ঠিক যেমন লেখা হয়",
    play: "ভিডিও এবার জবাব দেয়",
    price: "৳০",
    free: ["ওয়াটারমার্ক নেই", "অ্যাকাউন্ট লাগে না", "কোনো খরচ নেই"],
    end: "কিছু লিখুন। চলতে দেখুন।",
    foot: "ফ্রি মোশন গ্রাফিক্স স্টুডিও। বাংলা + English",
    quiz: { headline: "সবচেয়ে বড় গ্রহ কোনটি?", highlight: "সবচেয়ে বড়", items: ["মঙ্গল", "বৃহস্পতি", "শুক্র"] },
    cards: { headline: "কার্ডে চাপ দিন", highlight: "কার্ডে", items: ["ফোটন কী?", "আকাশ নীল কেন?", "আলো কত দ্রুত?"], details: ["আলোর ক্ষুদ্রতম কণা", "বাতাস নীল আলো বেশি ছড়ায়", "সেকেন্ডে ৩ লাখ কিমি"] },
  },
} as const;

/* ---------------------------------------------------------------- times */

export const CUT = { posters: 4, looks: 8, voice: 12, bangla: 16, play: 20, cards: 22, price: 24, end: 26 } as const;
export const ENTER = 3.25;
/** Posters start falling a little before the beat, so that they are down when it sounds. */
const EARLY = 0.16;
/** When each letter is typed. A hand is never perfectly even. */
export function typing(text: string): { text: string; at: number }[] {
  const g = graphemes(text);
  let sum = 0;
  const gaps = g.map((c, i) => (i ? (g[i - 1] === " " ? 0.8 : /[.।]/.test(g[i - 1]) ? 3.4 : 1) * (0.8 + rnd(5, i) * 0.4) : 0));
  const all = gaps.reduce((a, b) => a + b, 0);
  return g.map((c, i) => ({ text: c, at: 0.12 + ((sum += gaps[i]) / all) * 2.62 }));
}
export const DROPS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5].map((x) => CUT.posters + x);
export const LOOK_STEP = 0.5;
/** The voice lands on these. */
export const SPOKEN: Record<Lang, number[]> = { en: [12, 12.25, 12.5, 12.75, 13.5, 13.75, 14, 14.5, 14.75], bn: [12, 12.5, 13.5, 13.75, 14, 14.5, 14.75] };
export const SIGNS = [16.5, 17.5, 18.5];
export const PICK = 21;
export const FLIPS = [22.5, 23, 23.5];
export const TICKS = [24.5, 25, 25.5];

/* ---------------------------------------------------------------- tools */

function type(ctx: Ctx, size: number, weight = 800, stretch: CanvasFontStretch = "condensed", bn = false): void {
  ctx.font = `${weight} ${size}px ${FACE}, "Hind Siliguri", sans-serif`;
  ctx.fontStretch = stretch;
  ctx.letterSpacing = bn || stretch !== "condensed" ? "0px" : `${(-0.022 * size).toFixed(2)}px`;
}
const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);

/** Breaks words into rows and finds the largest size that fits the box. */
function fit(ctx: Ctx, text: string, w: number, h: number, max: number, set?: string[]): { size: number; rows: string[]; lead: number } {
  const lead = isBn(text) ? 1.16 : 0.92;
  for (let size = max; size > 20; size -= 4) {
    type(ctx, size, 800, "condensed", isBn(text));
    const rows: string[] = set ? [...set] : [];
    let row = "";
    for (const word of set ? [] : text.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (row && ctx.measureText(next).width > w) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    if (row) rows.push(row);
    if (rows.length * size * lead <= h && rows.every((r) => ctx.measureText(r).width <= w)) return { size, rows, lead };
  }
  return { size: 20, rows: [text], lead };
}

/** One row for each sentence. */
const sentences = (s: string) => s.split(/(?<=[.।])\s+/);

/** A weight on a string: the angle in degrees, `t` seconds after it was let go. */
const swing = (t: number, from: number, length: number) => (t < 0 ? from : from * Math.exp(-1.15 * t) * Math.cos((5.2 / Math.sqrt(length)) * t));
/** Falls in and stops with one small bounce. */
const fall = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2));

const thick = (f: Film) => (f.W > f.H ? 22 : 24);
const lineY = (f: Film) => (f.W > f.H ? 62 : 190);

/** The line itself. `give` bends it down in the middle, like a string that was plucked. */
function matra(ctx: Ctx, f: Film, y: number, color: string, give = 0, reach = 1, h = thick(f)): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.quadraticCurveTo((f.W * reach) / 2, y + give * 2, f.W * reach, y);
  ctx.lineTo(f.W * reach, y + h);
  ctx.quadraticCurveTo((f.W * reach) / 2, y + h + give * 2, 0, y + h);
  ctx.fill();
}
const pluck = (t: number, power: number) => (t < 0 ? 0 : power * Math.exp(-5 * t) * Math.sin(t * 38));

/** A tag that hangs from the line, for the few words each part needs. */
function tag(ctx: Ctx, f: Film, text: string, t: number, at: number, x: number, y: number, size: number, bg = C.lime, ink = C.ink): void {
  const p = fall(span(t, at, 0.42));
  if (t < at) return;
  type(ctx, size, 700, "normal", isBn(text));
  const w = ctx.measureText(text).width + size * 1.5;
  const h = size * (isBn(text) ? 2.05 : 1.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((swing(t - at, 5, 1.2) * TAU) / 360);
  ctx.translate(0, (p - 1) * (h + 40));
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -4, w, h + 4, [0, 0, size * 0.7, size * 0.7]);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, h * (isBn(text) ? 0.56 : 0.53));
  ctx.restore();
}

/* ---------------------------------------------------------------- clips */

interface Clip {
  project: VideoProject;
  canvas: OffscreenCanvas;
}
const clips = new Map<string, Clip>();
const none: ImageMap = new Map();
export function clip(project: VideoProject, t: number, width: number, play?: Play): OffscreenCanvas {
  const { w, h } = DIMENSIONS[project.aspect];
  let c = clips.get(`${project.id}|${width}`);
  if (!c) {
    c = { project, canvas: new OffscreenCanvas(width, Math.round((width * h) / w)) };
    clips.set(`${project.id}|${width}`, c);
  }
  const ctx = c.canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(width / w, 0, 0, width / w, 0, 0);
  renderFrame(ctx, project, getTheme(project.themeId), t, { images: none, play });
  return c.canvas;
}
const said = new Map<string, VideoProject>();
export function sentence(f: Film, theme: string, aspect: Aspect, layout: LayoutKind = "hero-title"): VideoProject {
  const key = `${f.lang}|${theme}|${aspect}|${layout}`;
  let p = said.get(key);
  if (!p) said.set(key, (p = { ...sentenceClip(COPY[f.lang].say, getTheme(theme), aspect, layout), id: key }));
  return p;
}
const shapeOf = (f: Film): Aspect => (f.W > f.H ? "16:9" : "9:16");
const solo = new Map<string, VideoProject>();
function scene(f: Film, kind: "quiz" | "cards"): VideoProject {
  const key = `${kind}|${f.lang}|${shapeOf(f)}`;
  let p = solo.get(key);
  if (p) return p;
  const c = COPY[f.lang];
  const s = SceneSchema.parse({ id: kind, start: 0, end: 5, transition: "cut", ...(kind === "quiz" ? { layout: "quiz", icon: "orbit", answer: 1, ...c.quiz } : { layout: "flip-cards", icon: "sparkles", ...c.cards, ...(f.W < f.H ? { headline: "", highlight: "" } : {}) }), ...(kind === "quiz" ? { items: [...c.quiz.items] } : { items: [...c.cards.items], details: [...c.cards.details] }) });
  p = blankProject({ id: key, name: "", language: f.lang, aspect: shapeOf(f), themeId: kind === "quiz" ? "little-planet" : "neo-brutalist", duration: 5, scenes: [s], options: { captions: false, captionStyle: "karaoke", particles: true, progressBar: false, waveform: false, handle: "", logoId: null, accent: null } });
  solo.set(key, p);
  return p;
}

const LOOKS: { theme: string; layout?: LayoutKind; from: number }[] = [
  { theme: "balloon-party", from: 1.1 },
  { theme: "neo-brutalist", from: 1 },
  { theme: "molten-chrome", from: 1.1 },
  { theme: "night-fireworks", from: 1.1 },
  { theme: "deep-sea", from: 1.1 },
  { theme: "rickshaw-art", from: 1 },
  { theme: "paper-village", from: 1.1 },
  { theme: "toy-studio", from: 1.1 },
];
const HUNG: { theme: string; aspect: Aspect; layout?: LayoutKind; drop: number }[] = [
  { theme: "kinetic-poster", aspect: "1:1", drop: 66 },
  { theme: "balloon-party", aspect: "9:16", drop: 34 },
  { theme: "midnight-horizon", aspect: "16:9", layout: "search-bar", drop: 96 },
  { theme: "neon-night", aspect: "9:16", drop: 48 },
  { theme: "clay-alpona", aspect: "1:1", drop: 104 },
  { theme: "molten-chrome", aspect: "9:16", drop: 30 },
  { theme: "toy-studio", aspect: "16:9", drop: 78 },
  { theme: "rickshaw-art", aspect: "9:16", drop: 44 },
];
/** Every theme the film shows, so their fonts can be loaded before the first frame. */
export const FILM_THEMES = [...new Set([...LOOKS, ...HUNG].map((x) => x.theme)), "little-planet"];

/* ---------------------------------------------------------------- parts */

function typed(ctx: Ctx, f: Film, t: number): void {
  const { W, H } = f;
  const keys = typing(COPY[f.lang].say);
  const up = ease.outExpo(span(t, ENTER + 0.06, 0.5));
  const y = lineY(f);
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, H);
  const pad = W > H ? 90 : 70;
  const { size, rows, lead } = fit(ctx, COPY[f.lang].say, W - pad * 2, H * (W > H ? 0.84 : 0.7), W > H ? 470 : 400, W > H ? sentences(COPY[f.lang].say) : undefined);
  // Everything typed so far is squeezed up into the line.
  const top = lerp(0, y, up);
  const tall = lerp(H, thick(f), up);
  const push = t < ENTER ? 0 : Math.sin(clamp((t - ENTER) / 0.06) * Math.PI) * 10;
  ctx.fillStyle = C.lime;
  ctx.fillRect(0, top + push, W, tall);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, W, tall);
  ctx.clip();
  ctx.translate(0, top + push);
  ctx.scale(1, tall / H);
  type(ctx, size, 800, "condensed", f.lang === "bn");
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.ink;
  const block = rows.length * size * lead;
  let base = (H - block) / 2 + size * (f.lang === "bn" ? 0.86 : 0.8);
  let left = keys.filter((k) => k.at <= t).map((k) => k.text).join("");
  let caret = { x: pad, y: base };
  for (const row of rows) {
    const part = left.slice(0, row.length);
    ctx.fillText(part, pad, base);
    if (left.length > 0 || caret.x === pad) caret = { x: pad + ctx.measureText(part).width + size * 0.04, y: base };
    left = left.slice(row.length + 1);
    if (!left) break;
    base += size * lead;
  }
  const idle = t - (keys.filter((k) => k.at <= t).at(-1)?.at ?? 0);
  if (up < 0.4 && (idle < 0.32 || Math.floor(idle * 2.6) % 2 === 0)) ctx.fillRect(caret.x, caret.y - size * 0.7, size * 0.07, size * 0.78);
  ctx.restore();
  if (up >= 1) matra(ctx, f, y, C.lime, pluck(t - ENTER - 0.35, 26));
}

function posters(ctx: Ctx, f: Film, t: number): void {
  const { W, H } = f;
  const wide = W > H;
  const lt = t - CUT.posters;
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, H);
  const rows = wide ? [{ y: lineY(f), list: HUNG, tall: 830, dir: 1 }] : [{ y: lineY(f), list: HUNG.slice(0, 4), tall: 720, dir: 1 }, { y: 1060, list: HUNG.slice(4), tall: 720, dir: -1 }];
  rows.forEach((row, r) => {
    const sizes = row.list.map((p) => {
      const h = p.aspect === "9:16" ? row.tall : p.aspect === "1:1" ? row.tall * 0.68 : row.tall * 0.53;
      const d = DIMENSIONS[p.aspect];
      return { w: Math.round((h * d.w) / d.h), h: Math.round(h) };
    });
    const gap = 58;
    const all = sizes.reduce((a, s) => a + s.w + gap, 0) - gap;
    const go = ease.inOutCubic(span(t, CUT.posters + 0.5, 3.5));
    const from = 70;
    const to = W - all - 70;
    let x = row.dir > 0 ? lerp(from, to, go) : lerp(to, from, go);
    matra(ctx, f, row.y, C.lime, DROPS.reduce((a, d) => a + pluck(t - d - 0.2, 7), pluck(t - ENTER - 0.35, 26)), r ? ease.outExpo(span(lt, 0, 0.5)) : 1);
    // Nothing is seen above its own line.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, row.y, W, H);
    ctx.clip();
    row.list.forEach((p, i) => {
      // On a tall screen the two rows fill up in turns.
      const at = DROPS[wide ? i : i * 2 + r];
      const { w, h } = sizes[i];
      const px = x;
      x += w + gap;
      if (t < at - EARLY || px > W + 60 || px + w < -60) return;
      const drop = fall(span(t, at - EARLY, 0.5));
      const y = row.y + thick(f) - 4;
      ctx.save();
      ctx.translate(px + w / 2, y);
      ctx.rotate((swing(t - at - 0.1, i % 2 ? 7 : -8, 1.4 + p.drop / 60) * TAU) / 360);
      ctx.translate(0, (drop - 1) * (h + p.drop + 80));
      ctx.fillStyle = C.line;
      for (const s of [-0.34, 0.34]) ctx.fillRect(s * w - 2.5, 0, 5, p.drop + 6);
      ctx.shadowColor = "rgba(0,0,0,.4)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 26;
      ctx.beginPath();
      ctx.roundRect(-w / 2, p.drop, w, h, [6, 6, 34, 34]);
      ctx.fillStyle = "#000";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.clip();
      ctx.drawImage(clip(sentence(f, p.theme, p.aspect, p.layout), 0.35 + (t - at), w), -w / 2, p.drop);
      ctx.restore();
    });
    ctx.restore();
    matra(ctx, f, row.y, C.lime, DROPS.reduce((a, d) => a + pluck(t - d - 0.2, 7), 0), r ? ease.outExpo(span(lt, 0, 0.5)) : 1);
  });
}

function looks(ctx: Ctx, f: Film, t: number): void {
  const { W, H } = f;
  const lt = t - CUT.looks;
  const i = Math.min(LOOKS.length - 1, Math.floor(lt / LOOK_STEP + 1e-6));
  const l = LOOKS[i];
  const inside = lt - i * LOOK_STEP;
  // Each look lands a little too large and settles, so the cuts feel like stamps.
  const k = 1 + 0.07 * (1 - ease.outExpo(clamp(inside / 0.32)));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(k, k);
  ctx.drawImage(clip(sentence(f, l.theme, shapeOf(f), l.layout), l.from + inside, W), -W / 2, -H / 2, W, H);
  ctx.restore();
  matra(ctx, f, W > H ? 0 : lineY(f) - 60, C.lime, 0);
  const n = Math.round(lerp(1, 54, clamp((i + 1) / LOOKS.length)));
  const text = COPY[f.lang].looks.replace(/54|৫৪/, f.lang === "bn" ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(n));
  tag(ctx, f, text, t, CUT.looks + 0.02, W / 2, (W > H ? 0 : lineY(f) - 60) + thick(f), W > H ? 54 : 62);
}

function voice(ctx: Ctx, f: Film, t: number): void {
  const { W, H, lang } = f;
  const wide = W > H;
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, H);
  const at = SPOKEN[lang];
  const loud = at.reduce((a, s) => Math.max(a, t < s ? 0 : Math.exp(-4.2 * (t - s))), 0);
  const y = wide ? 210 : 470;
  const h = thick(f);
  // The line hears the voice.
  ctx.fillStyle = C.lime;
  ctx.beginPath();
  const wave = (x: number) => {
    const u = x / W;
    const bell = Math.pow(Math.sin(u * Math.PI), 1.4);
    return bell * loud * (wide ? 118 : 170) * (0.6 * Math.sin(u * 31 - t * 21) + 0.4 * Math.sin(u * 67 + t * 33));
  };
  for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y + wave(x));
  for (let x = W; x >= 0; x -= 6) ctx.lineTo(x, y + wave(x) + h);
  ctx.fill();

  const lines = COPY[lang].voice.map((s) => s.split(" "));
  let n = 0;
  const second = t >= at[lines[0].length] - 0.2;
  lines.forEach((words, li) => {
    const first = n;
    n += words.length;
    if (second !== (li === 1)) return;
    const { size, rows, lead } = fit(ctx, words.join(" "), W - (wide ? 180 : 120), wide ? 620 : 1050, wide ? 400 : 330);
    let k = first;
    const block = rows.length * size * lead;
    let base = y + h + ((wide ? H - 40 : H - 260) - y - h - block) / 2 + size * (lang === "bn" ? 0.86 : 0.8);
    // The box reaches as high and as low as the letters do, and no further.
    type(ctx, size, 800, "condensed", lang === "bn");
    const low = Math.max(size * 0.16, ...words.map((w) => ctx.measureText(w).actualBoundingBoxDescent + size * 0.05));
    const high = Math.max(...words.map((w) => ctx.measureText(w).actualBoundingBoxAscent)) + size * 0.07;
    const after: (() => void)[] = [];
    for (const row of rows) {
      type(ctx, size, 800, "condensed", lang === "bn");
      let x = (W - ctx.measureText(row).width) / 2;
      const space = ctx.measureText(" ").width;
      for (const word of row.split(" ")) {
        const w = ctx.measureText(word).width;
        const since = t - at[k];
        const now = since >= 0 && (k + 1 >= at.length || t < at[k + 1]) && since < 0.9;
        const at0 = base;
        const x0 = x;
        const n0 = k;
        // The lit word goes first, so its box never covers a letter hanging from the row above.
        if (since >= -0.02) (now ? (f: () => void) => f() : (f: () => void) => after.push(f))(() => {
          type(ctx, size, 800, "condensed", lang === "bn");
          const p = fall(span(since, 0, 0.26));
          ctx.save();
          ctx.translate(x0 + w / 2, at0 - size * 0.3);
          ctx.rotate(((n0 % 2 ? 1 : -1) * (1 - p) * 9 * TAU) / 360);
          ctx.translate(0, (p - 1) * size * 0.8);
          ctx.globalAlpha = clamp(p * 2);
          if (now) {
            ctx.fillStyle = C.lime;
            ctx.beginPath();
            ctx.roundRect(-w / 2 - size * 0.09, size * 0.3 - high, w + size * 0.18, high + low, [6, 6, size * 0.16, size * 0.16]);
            ctx.fill();
          }
          ctx.fillStyle = now ? C.ink : C.fog;
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.fillText(word, 0, size * 0.3);
          ctx.restore();
        });
        x += w + space;
        k++;
      }
      base += size * lead;
    }
    for (const draw of after) draw();
  });
}

/** Measured from the letters, in parts of the type size: how high the headstroke is, how thick, and how deep the word goes. */
const SIGN_WORDS: { text: string; font: string; weight: number; top: number; bar: number; deep: number }[] = [
  { text: "স্বপ্ন", font: '"Anek Bangla Variable"', weight: 800, top: 0.664, bar: 0.121, deep: 0.109 },
  { text: "বৃষ্টি", font: '"Baloo Da 2"', weight: 800, top: 0.629, bar: 0.116, deep: 0.391 },
  { text: "বাংলা", font: '"Tiro Bangla"', weight: 400, top: 0.62, bar: 0.041, deep: 0.063 },
];
export const SIGN_FONTS = SIGN_WORDS.map((s) => [`${s.weight} 100px ${s.font}`, s.text] as const);

function bangla(ctx: Ctx, f: Film, t: number): void {
  const { W, H } = f;
  const wide = W > H;
  ctx.fillStyle = C.fog;
  ctx.fillRect(0, 0, W, H);
  const y = wide ? 330 : 690;
  const reach = ease.inOutCubic(span(t, CUT.bangla, 0.5));
  ctx.letterSpacing = "0px";
  // Between the line and the words at the bottom there is only so much room, and the tail of বৃ needs a lot of it.
  const sizes = SIGN_WORDS.map((s, i) => {
    ctx.font = `${s.weight} 100px ${s.font}`;
    ctx.fontStretch = i ? "normal" : "condensed";
    return Math.min((W * (wide ? 0.56 : 0.86)) / (ctx.measureText(s.text).width / 100), wide ? 640 : 760, (wide ? 560 : 680) / (s.top + s.deep));
  });
  // The line becomes as thick as the headstroke of the word that hangs from it.
  const bars = SIGN_WORDS.map((s, i) => s.bar * sizes[i]);
  const now = Math.max(0, SIGNS.findLastIndex((at) => t >= at));
  const from = bars[Math.max(0, now - 1)];
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, y, W * reach, from + (bars[now] - from) * ease.outExpo(span(t, SIGNS[now], 0.4)));
  SIGN_WORDS.forEach((s, i) => {
    const at = SIGNS[i];
    // The old word is out of the way before the next one lands.
    const gone = (SIGNS[i + 1] ?? 99) - 0.24;
    if (t < at || t > gone + 0.26) return;
    ctx.save();
    const size = sizes[i];
    ctx.font = `${s.weight} ${size}px ${s.font}`;
    ctx.fontStretch = i ? "normal" : "condensed";
    const base = y + size * s.top;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    const parts = graphemes(s.text);
    const total = ctx.measureText(s.text).width;
    const x0 = (W - total) / 2;
    let before = "";
    parts.forEach((g, k) => {
      const a = ctx.measureText(before).width;
      before += g;
      const b = ctx.measureText(before).width;
      const start = at + k * 0.09;
      const p = fall(span(t, start, 0.36));
      if (t < start) return;
      const out = t > gone ? ease.inCubic(span(t, gone + k * 0.02, 0.22)) : 0;
      ctx.save();
      ctx.translate(x0 + (a + b) / 2, y);
      ctx.rotate((swing(t - start, k % 2 ? 10 : -10, 1.1) * TAU) / 360 + out * (k % 2 ? 0.5 : -0.4));
      ctx.translate(0, (p - 1) * size * 1.3 + out * H);
      ctx.fillText(g, a - (a + b) / 2, base - y);
      ctx.restore();
    });
    ctx.restore();
  });
  const say = COPY[f.lang].bangla;
  const p = ease.outExpo(span(t, 16.75, 0.5));
  if (p > 0) {
    const room = fit(ctx, say, W - (wide ? 200 : 120), wide ? 120 : 260, wide ? 84 : 104, wide || f.lang === "bn" ? undefined : ["Bangla, set the", "way it is written"]);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    type(ctx, room.size, 800, "condensed", f.lang === "bn");
    room.rows.forEach((r, i) => ctx.fillText(r, W / 2, (wide ? H - 76 : H - 420) + (1 - p) * 60 + (i - (wide ? room.rows.length - 1 : 0)) * room.size * 1.1));
    ctx.restore();
  }
}

/** A plain pointing hand would look like clip art. This is the same cursor everyone knows, only larger. */
function cursor(ctx: Ctx, x: number, y: number, k: number, press: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (1 - press * 0.16), k * (1 - press * 0.16));
  ctx.beginPath();
  [[0, 0], [0, 17], [4, 13.2], [6.6, 19.2], [9.4, 18], [6.8, 12.1], [12.2, 12.1]].forEach(([a, b]) => ctx.lineTo(a, b));
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0a0f0d";
  ctx.stroke();
  ctx.restore();
}

/** Where the answers of each scene are. */
const places = new Map<string, Play["hits"]>();
function playing(ctx: Ctx, f: Film, t: number): void {
  const { W, H } = f;
  const cards = t >= CUT.cards;
  const cut = cards ? CUT.cards : CUT.play;
  const p = scene(f, cards ? "cards" : "quiz");
  const { w } = DIMENSIONS[p.aspect];
  const lt = 0.9 + (t - cut);
  const play = newPlay(lt);
  if (!cards && t >= PICK) {
    play.picks.quiz = { index: 1, at: 0.9 + PICK - cut };
    play.right = 1;
    play.asked = 1;
  }
  if (cards) play.flips.cards = Object.fromEntries(FLIPS.flatMap((s, i) => (t >= s ? [[i, 0.9 + s - cut]] : [])));
  ctx.drawImage(clip(p, lt, W, play), 0, 0, W, H);

  // The painters report where the answers are, so the cursor really points at them.
  const k = W / w;
  let hits = places.get(p.id);
  if (!hits) {
    const ask = newPlay(2);
    clip(p, 2, W, ask);
    places.set(p.id, (hits = ask.hits));
    ctx.drawImage(clip(p, lt, W, play), 0, 0, W, H);
  }
  const spot = (i: number) => {
    const h = hits.find((x) => x.index === i);
    return h ? { x: (h.x + h.w * 0.62) * k, y: (h.y + h.h * 0.6) * k } : { x: W / 2, y: H / 2 };
  };
  const path = cards ? [{ at: CUT.cards, ...spot(1), y: H * 1.05 }, ...FLIPS.map((at, i) => ({ at, ...spot(i) }))] : [{ at: CUT.play + 0.15, x: W * 0.96, y: H * 1.06 }, { at: PICK, ...spot(1) }];
  let i = path.findLastIndex((s) => t >= s.at);
  i = Math.max(0, i);
  const a = path[i];
  const b = path[i + 1] ?? a;
  const go = b === a ? 0 : ease.inOutCubic(clamp((t - a.at) / Math.max(0.01, b.at - a.at - 0.06)));
  const press = Math.max(0, ...(cards ? FLIPS : [PICK]).map((s) => 1 - Math.abs(t - s) / 0.1));
  matra(ctx, f, W > H ? 0 : lineY(f) - 60, cards ? C.ink : C.lime);
  tag(ctx, f, COPY[f.lang].play, t, CUT.play + 0.05, W / 2, (W > H ? 0 : lineY(f) - 60) + thick(f), W > H ? 48 : 56, cards ? C.ink : C.lime, cards ? C.lime : C.ink);
  cursor(ctx, lerp(a.x, b.x, go), lerp(a.y, b.y, go), W > H ? 5.4 : 6.4, press);
}

function price(ctx: Ctx, f: Film, t: number): void {
  const { W, H, lang } = f;
  const wide = W > H;
  const c = COPY[lang];
  ctx.fillStyle = C.lime;
  ctx.fillRect(0, 0, W, H);
  const y = lineY(f);
  const cx = wide ? W * 0.29 : W / 2;
  const size = wide ? 780 : 820;
  const drop = fall(span(t, CUT.price, 0.36));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, W, H);
  ctx.clip();
  ctx.translate(cx, y);
  ctx.rotate((swing(t - CUT.price - 0.1, -9, 2) * TAU) / 360);
  ctx.translate(0, (drop - 1) * H);
  ctx.fillStyle = C.ink;
  type(ctx, size, 800, "condensed", lang === "bn");
  const m = ctx.measureText(c.price);
  const top = wide ? 150 : 150;
  for (const s of [-0.3, 0.3]) ctx.fillRect(s * m.width - 5, 0, 10, top + 60);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(c.price, 0, top + m.actualBoundingBoxAscent);
  ctx.restore();
  matra(ctx, f, y, C.ink, pluck(t - CUT.price - 0.12, 20));
  const text = wide ? { x: W * 0.52, y: 470, gap: 168, size: lang === "bn" ? 118 : 146 } : { x: 80, y: 1290, gap: 160, size: lang === "bn" ? 122 : 150 };
  c.free.forEach((s, i) => {
    const p = ease.outExpo(span(t, TICKS[i] - 0.02, 0.35));
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(p * 1.5);
    type(ctx, text.size, 800, "condensed", lang === "bn");
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.fillText(s, text.x + (1 - p) * 130, text.y + i * text.gap);
    ctx.restore();
  });
}

function end(ctx: Ctx, f: Film, t: number): void {
  const { W, H, lang } = f;
  const wide = W > H;
  const c = COPY[lang];
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, H);
  const y = wide ? 250 : 620;
  const size = wide ? 560 : 580;
  const reach = ease.outExpo(span(t, CUT.end, 0.45));
  ctx.save();
  ctx.font = `800 ${size}px ${FACE}`;
  ctx.fontStretch = "semi-condensed";
  ctx.letterSpacing = "0px";
  // Where the headstroke of this face begins and how thick it is. The line is the same, so the two are one shape.
  const head = size * 0.654;
  const bar = size * 0.1245;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.lime;
  const name = "চিত্র";
  const total = ctx.measureText(name).width;
  let before = "";
  graphemes(name).forEach((g, k) => {
    const a = ctx.measureText(before).width;
    before += g;
    const b = ctx.measureText(before).width;
    const at = CUT.end + 0.12 + k * 0.12;
    if (t < at) return;
    const p = fall(span(t, at, 0.4));
    ctx.save();
    ctx.translate((W - total) / 2 + (a + b) / 2, y);
    ctx.rotate((swing(t - at, k ? 8 : -9, 1.3) * TAU) / 360);
    ctx.translate(0, (p - 1) * size * 1.2);
    ctx.fillText(g, a - (a + b) / 2, head);
    ctx.restore();
  });
  ctx.restore();
  ctx.fillStyle = C.lime;
  ctx.fillRect(0, y, W * reach, bar);
  const p = ease.outExpo(span(t, 27, 0.6));
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.fog;
  const say = fit(ctx, c.end, W - (wide ? 200 : 140), wide ? 130 : 400, wide ? 112 : 170, wide ? undefined : sentences(c.end));
  type(ctx, say.size, 800, "condensed", lang === "bn");
  const at = wide ? 846 : 1290;
  say.rows.forEach((r, i) => ctx.fillText(r, W / 2, at + i * say.size * say.lead * 1.04 + (1 - p) * 50));
  ctx.fillStyle = C.mist;
  type(ctx, wide ? 42 : 44, 450, "normal");
  ctx.fillText(f.site || c.foot, W / 2, (wide ? 940 : at + say.rows.length * say.size * say.lead + 40) + (1 - p) * 50);
  ctx.restore();
}

export function draw(ctx: Ctx, f: Film, t: number): void {
  ctx.globalAlpha = 1;
  ctx.shadowColor = "transparent";
  if (t < CUT.posters - EARLY) typed(ctx, f, t);
  else if (t < CUT.looks) posters(ctx, f, t);
  else if (t < CUT.voice) looks(ctx, f, t);
  else if (t < CUT.bangla) voice(ctx, f, t);
  else if (t < CUT.play) bangla(ctx, f, t);
  else if (t < CUT.price) playing(ctx, f, t);
  else if (t < CUT.end) price(ctx, f, t);
  else end(ctx, f, t);
}
