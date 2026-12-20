import type { FontSpec, ThemeConfig } from "../themes/types";
import { POWER, type Box, type Env } from "./env";
import { drawIcon } from "./icons";
import { TAU, alpha, around, clamp, ease, faded, hexToRgb, lerp, mix, mod, rnd, roundRect, span, type Ctx } from "./math";
import { solid } from "./solid";
import { baseline, fitText, graphemes, hasBengali, highlightRange, setFont, type FitOptions, type TextLayout } from "./text";

/** Black or white, whichever reads better on a colour. */
export function onColor(color: string): string {
  if (!color.startsWith("#")) return "#ffffff";
  const [r, g, b] = hexToRgb(color).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#101418" : "#ffffff";
}

/* --------------------------------------------------------------- word paint */

/** Where a block sits and what time it is, so colour can flow across a whole title. */
interface Flow {
  x: number;
  w: number;
  t: number;
}

/** The theme's three liveliest colours, sliding slowly sideways without a visible seam. */
export function flowing(ctx: Ctx, theme: ThemeConfig, f: Flow): CanvasGradient {
  const p = theme.palette;
  const L = Math.max(200, f.w);
  const x0 = f.x - mod(f.t * 0.16, 1) * L;
  const g = ctx.createLinearGradient(x0, 0, x0 + 2 * L, L * 0.12);
  const c = [p.accent, p.accent2, p.hlBg];
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, c[i % 3]);
  return g;
}

function paintWord(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, theme: ThemeConfig, plain: boolean, flow: Flow): void {
  const fx = plain ? "none" : theme.type.effect;
  const p = theme.palette;
  if (plain && theme.type.effect === "chrome") {
    // Small text can land on the bright sun, so it carries a dark rim of its own.
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(26,4,64,0.82)";
    ctx.lineWidth = size * 0.2;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = !plain && color === p.accent && theme.type.highlight === "gradient" ? flowing(ctx, theme, flow) : color;
  switch (fx) {
    case "gradient":
      if (color === p.text) {
        const g = ctx.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.2);
        g.addColorStop(0.1, p.text);
        g.addColorStop(1, mix(p.text, p.accent2, 0.5));
        ctx.fillStyle = g;
      } else if (color === p.accent) ctx.fillStyle = flowing(ctx, theme, flow);
      ctx.fillText(text, x, y);
      return;
    case "extrude": {
      // A solid block of colour behind the letters, built from many thin copies.
      const n = Math.max(3, Math.round(size * 0.05));
      const face = ctx.fillStyle;
      ctx.fillStyle = p.accent2;
      ctx.strokeStyle = "#101418";
      ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.07;
      ctx.strokeText(text, x + n * 2, y + n * 2);
      for (let i = n; i >= 1; i--) ctx.fillText(text, x + i * 2, y + i * 2);
      ctx.strokeText(text, x, y);
      ctx.fillStyle = face;
      ctx.fillText(text, x, y);
      return;
    }
    case "solid": {
      // Only seen where 3D is not available: the same idea, drawn flat.
      const n = Math.max(3, Math.round(size * 0.07));
      const face = ctx.fillStyle;
      ctx.fillStyle = mix(color, theme.type.solid?.shade ?? "#000000", 0.5);
      for (let i = n; i >= 1; i--) ctx.fillText(text, x + i * 0.7, y + i);
      ctx.fillStyle = face;
      ctx.fillText(text, x, y);
      return;
    }
    case "hollow":
      if (color === p.text) {
        // Filled with the page colour afterwards, which hides the overlaps inside Bangla letters.
        ctx.lineJoin = "round";
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(4, size * 0.055);
        ctx.strokeText(text, x, y);
        ctx.fillStyle = theme.background.stops[0].color;
      }
      ctx.fillText(text, x, y);
      return;
    case "silver": {
      const g = ctx.createLinearGradient(0, y - size * 0.82, 0, y + size * 0.18);
      const bands: [number, string][] = color === p.text
        ? [[0, "#ffffff"], [0.3, "#c3cbf2"], [0.5, "#6a74bd"], [0.56, "#f7f8ff"], [0.8, "#a5afe6"], [1, "#ffffff"]]
        : [[0, "#fff2fb"], [0.3, "#ff9be0"], [0.5, "#a83df0"], [0.56, "#ffe3f7"], [0.8, "#ff7ad1"], [1, "#ffffff"]];
      bands.forEach(([a, c]) => g.addColorStop(a, c));
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(48,38,130,0.42)";
      ctx.shadowBlur = size * 0.16;
      ctx.shadowOffsetY = size * 0.05;
      ctx.strokeStyle = "#2a2a70";
      ctx.lineWidth = size * 0.1;
      ctx.strokeText(text, x, y);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = g;
      ctx.fillText(text, x, y);
      return;
    }
    case "split": {
      const o = size * 0.032;
      const face = ctx.fillStyle;
      ctx.globalAlpha *= 0.8;
      ctx.fillStyle = "#ff2e63";
      ctx.fillText(text, x - o, y);
      ctx.fillStyle = "#19e3ff";
      ctx.fillText(text, x + o, y);
      ctx.globalAlpha /= 0.8;
      ctx.fillStyle = face;
      ctx.fillText(text, x, y);
      return;
    }
    case "soft-shadow":
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = size * 0.22;
      ctx.shadowOffsetY = size * 0.05;
      ctx.fillText(text, x, y);
      ctx.shadowColor = "transparent";
      return;
    case "glow":
      ctx.shadowColor = alpha(color === p.text ? p.accent : color, 0.85);
      ctx.shadowBlur = size * 0.34;
      ctx.fillText(text, x, y);
      ctx.shadowColor = "transparent";
      return;
    case "outline":
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#101418";
      ctx.lineWidth = size * 0.17;
      ctx.strokeText(text, x + size * 0.045, y + size * 0.06);
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
      return;
    case "chrome": {
      if (size < 88) {
        // Too small for a readable gradient: keep the neon rim and use flat colour.
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#1a0440";
        ctx.lineWidth = size * 0.16;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = color === p.text ? "#ffffff" : p.hlText;
        ctx.fillText(text, x, y);
        return;
      }
      const g = ctx.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.12);
      if (color === p.text) [[0, "#ffffff"], [0.42, "#9fe9ff"], [0.52, "#3b1a86"], [0.6, "#ff5fb8"], [1, "#ffe9f6"]].forEach(([a, c]) => g.addColorStop(a as number, c as string));
      else [[0, "#fff7c2"], [0.45, "#ffd23f"], [0.53, "#b3206e"], [1, "#ff8ac6"]].forEach(([a, c]) => g.addColorStop(a as number, c as string));
      ctx.lineJoin = "round";
      ctx.shadowColor = alpha(p.accent, 0.9);
      ctx.shadowBlur = size * 0.28;
      ctx.strokeStyle = "#1a0440";
      ctx.lineWidth = size * 0.1;
      ctx.strokeText(text, x, y);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = g;
      ctx.fillText(text, x, y);
      return;
    }
    case "stack":
      ctx.strokeStyle = alpha(color, 0.3);
      ctx.lineWidth = 2;
      for (let i = 3; i >= 1; i--) ctx.strokeText(text, x, y + i * size * 0.09);
      ctx.fillText(text, x, y);
      return;
    case "chalk":
      ctx.globalAlpha *= 0.34;
      ctx.fillText(text, x + 2.4, y + 1.4);
      ctx.fillText(text, x - 1.6, y - 1.2);
      ctx.globalAlpha /= 0.34;
      ctx.fillText(text, x, y);
      return;
    case "gold": {
      const g = ctx.createLinearGradient(0, y - size * 0.78, 0, y + size * 0.2);
      if (color === p.text) [[0, "#fffaf0"], [1, "#e9d3a4"]].forEach(([a, c]) => g.addColorStop(a as number, c as string));
      else [[0, "#fbe9b8"], [0.5, "#d9b160"], [1, "#a87a2d"]].forEach(([a, c]) => g.addColorStop(a as number, c as string));
      ctx.fillStyle = g;
      ctx.fillText(text, x, y);
      return;
    }
    case "pixel-shadow": {
      const o = Math.max(4, Math.round(size * 0.09));
      ctx.fillStyle = "#0d0a33";
      ctx.fillText(text, x + o, y + o);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      return;
    }
    default:
      ctx.fillText(text, x, y);
  }
}

/* -------------------------------------------------------------- text blocks */

export interface TextBlock {
  raw: string;
  spec: FontSpec;
  layout: TextLayout;
  w: number;
  h: number;
  size: number;
}

export function text(env: Env, raw: string, spec: FontSpec, o: FitOptions): TextBlock {
  const layout = fitText(env.ctx, raw, spec, o);
  return { raw, spec, layout, w: o.maxWidth, h: layout.height, size: layout.size };
}

export interface BlockOptions {
  align?: "left" | "center" | "right";
  color?: string;
  delay?: number;
  highlight?: string;
  /** "title" uses the theme's own motion. "soft" is a quiet rise for supporting text. */
  motion?: "title" | "soft" | "none";
  plain?: boolean;
}

interface Pose {
  a: number;
  dx: number;
  dy: number;
  s: number;
  rot: number;
  clip?: "line" | "wipe";
  reveal: number;
  sx?: number;
  sy?: number;
  skew?: number;
  /** The point that stays put while the word scales or turns. 0,0 is its top left, 1,1 its bottom right. */
  px?: number;
  py?: number;
  /** Step between faint copies that read as motion blur. */
  ghost?: number;
  /** Copies on both sides look like focus pulling. On one side they look like speed. */
  both?: boolean;
  /** Distance between the red and blue ghosts of a glitch. */
  split?: number;
  /** Seconds since this word began, when its letters arrive one after another. */
  letters?: number;
  /** The word lands in the accent colour for a moment. */
  flash?: boolean;
}

function pose(preset: ThemeConfig["motion"]["preset"], lt: number, delay: number, i: number, size: number, lh: number, line = 0): Pose {
  const base: Pose = { a: 1, dx: 0, dy: 0, s: 1, rot: 0, reveal: 1 };
  const p = (d: number) => span(lt, delay, d);
  switch (preset) {
    case "mask":
      return { ...base, a: p(0.75) > 0 ? 1 : 0, dy: (1 - ease.outExpo(p(0.75))) * lh * 1.15, clip: p(0.75) < 1 ? "line" : undefined };
    case "spring":
      return { ...base, a: clamp(p(0.85) * 5), s: 0.35 + 0.65 * ease.spring(p(0.85)), dy: (1 - ease.outCubic(p(0.85))) * size * 0.25 };
    case "slide":
      return { ...base, a: clamp(p(0.55) * 2.4), dx: -(1 - ease.outQuint(p(0.55))) * size };
    case "slam":
      return { ...base, a: clamp(p(0.42) * 4), s: 1 + (1 - ease.outExpo(p(0.42))) * 0.95, rot: (1 - ease.outExpo(p(0.42))) * (i % 2 ? 0.1 : -0.1) };
    case "step": {
      const q = Math.floor(p(0.45) * 5) / 5;
      return { ...base, a: p(0.45) > 0 ? 1 : 0, dy: -(1 - q) * size * 1.1 };
    }
    case "flicker": {
      const q = p(0.55);
      return { ...base, a: q <= 0 ? 0 : q >= 1 ? 1 : rnd(i + 7, Math.floor(lt * 24)) < q * 0.9 ? 1 : 0.14 };
    }
    case "write":
      return { ...base, a: p(0.5) > 0 ? 1 : 0, clip: p(0.5) < 1 ? "wipe" : undefined, reveal: ease.inOutSine(p(0.5)) };
    case "cascade":
      return { ...base, a: lt > delay ? 1 : 0, letters: lt - delay };
    case "focus": {
      const e = ease.outExpo(p(0.85));
      return { ...base, a: ease.outCubic(clamp(p(0.85) * 1.8)), s: 1.14 - 0.14 * e, ghost: e < 0.985 ? (1 - e) * size * 0.16 : 0, both: true };
    }
    case "pop": {
      const q = p(0.6);
      return { ...base, a: clamp(q * 9), s: 0.25 + 0.75 * ease.outBack(q), rot: (1 - ease.outCubic(q)) * (i % 2 ? 0.16 : -0.16), flash: q < 0.42 };
    }
    case "stretch": {
      const q = p(0.7);
      return { ...base, a: clamp(q * 7), sy: Math.max(0.02, ease.spring(q)), sx: 1.18 - 0.18 * ease.outExpo(q), py: i % 2 ? 0.12 : 0.88 };
    }
    case "whip": {
      const q = p(0.55);
      const e = ease.outExpo(q);
      const from = line % 2 ? 1 : -1;
      return { ...base, a: clamp(q * 4), dx: from * (1 - e) * size * 4.5, skew: from * (1 - e) * 0.5, ghost: e < 0.985 ? from * (1 - e) * size * 0.5 : 0 };
    }
    case "glitch": {
      const q = p(0.5);
      const f = Math.floor(lt * 20);
      if (q < 1) return { ...base, a: q <= 0 ? 0 : rnd(i + 3, f) < 0.3 + q ? 1 : 0.08, dx: (rnd(i + 5, f) - 0.5) * size * 0.6 * (1 - q), split: size * 0.09 * (1 - q) + 2 };
      // It never sits completely still: every couple of seconds the signal slips again.
      const slip = mod(lt + (i % 3) * 0.05, 2.3) < 0.13;
      return slip ? { ...base, dx: (rnd(i + 9, f) - 0.5) * size * 0.12, split: size * 0.055 } : base;
    }
    case "flip": {
      const q = p(0.7);
      return { ...base, a: clamp(q * 6), sy: Math.max(0.02, ease.outBack(q)), skew: (1 - ease.outCubic(q)) * 0.55, dy: (1 - ease.outExpo(q)) * size * 0.55 };
    }
    case "swing": {
      const q = p(1.15);
      return { ...base, a: clamp(q * 8), rot: q >= 1 ? 0 : (i % 2 ? 0.5 : -0.5) * Math.exp(-4.4 * q) * Math.cos(q * 10), px: i % 2 ? 1 : 0, py: 0, dy: -(1 - ease.outCubic(clamp(q * 2.2))) * size * 0.4 };
    }
    case "drop":
      return { ...base, a: clamp(p(0.8) * 5), dy: -(1 - ease.outBounce(p(0.8))) * size * 1.1, rot: (1 - ease.outCubic(p(0.8))) * (i % 2 ? 0.2 : -0.16) };
    default:
      return { ...base, a: ease.outCubic(clamp(p(0.7) * 1.5)), dy: (1 - ease.outExpo(p(0.7))) * size * 0.6 };
  }
}

const TYPE_RATE = 0.038;
const LETTER_STEP = 0.032;

/**
 * Letters rise one after another. The whole word is always drawn as one piece of shaped text and
 * only seen through one letter-wide window at a time, so Bangla conjuncts and joins never break.
 */
function cascade(ctx: Ctx, text: string, x: number, top: number, w: number, size: number, lh: number, since: number, paint: () => void): void {
  const parts = graphemes(text);
  const step = Math.min(LETTER_STEP, 0.4 / parts.length);
  if (since > parts.length * step + 0.6) return paint();
  let run = "";
  let left = 0;
  parts.forEach((g, j) => {
    run += g;
    const right = j === parts.length - 1 ? w : ctx.measureText(run).width;
    const q = span(since, j * step, 0.55);
    if (q > 0) {
      ctx.save();
      ctx.translate(0, (1 - ease.outBack(q)) * lh * 0.85);
      ctx.beginPath();
      ctx.rect(x + left - (j ? 0 : size * 0.3), top - lh * 0.4, right - left + (j ? 0 : size * 0.3) + (j === parts.length - 1 ? size * 0.3 : 0.6), lh * 1.8);
      ctx.clip();
      ctx.globalAlpha *= clamp(q * 3);
      paint();
      ctx.restore();
    }
    left = right;
  });
}

/** Draws a fitted block with its top-left corner at (x, y). Returns when the entrance has finished. */
export function drawBlock(env: Env, b: TextBlock, x: number, y: number, o: BlockOptions = {}): number {
  const { ctx, theme, lt } = env;
  const { layout: L, spec } = b;
  const pal = theme.palette;
  const color = o.color ?? pal.text;
  const delay = o.delay ?? 0;
  const mode = o.motion ?? "soft";
  const align = o.align ?? "left";
  const tokens = L.lines.flatMap((l) => l.tokens);
  if (!tokens.length) return delay;
  const hl = o.highlight ? highlightRange(tokens.map((t) => t.text), o.highlight) : new Set<number>();
  const style = theme.type.highlight;
  const stagger = Math.min(theme.motion.stagger, 0.8 / tokens.length);
  const lineX = L.lines.map((l) => (align === "center" ? x + (b.w - l.width) / 2 : align === "right" ? x + b.w - l.width : x));
  if (env.regions) {
    const m = ctx.getTransform();
    const left = Math.min(...lineX);
    const wide = Math.max(...L.lines.map((l) => l.width));
    const xs = [left, left + wide].flatMap((px) => [y, y + b.h].map((py) => m.a * px + m.c * py + m.e));
    const ys = [left, left + wide].flatMap((px) => [y, y + b.h].map((py) => m.b * px + m.d * py + m.f));
    env.regions.push({ raw: b.raw, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
  }
  const isBn = hasBengali(b.raw);
  const typing = mode === "title" && theme.motion.preset === "type";

  let budget = Infinity;
  let caret: { x: number; y: number } | null = null;
  if (typing) {
    const total = tokens.reduce((n, t) => n + graphemes(t.text).length, 0);
    const rate = Math.min(TYPE_RATE, 1.6 / Math.max(1, total));
    budget = Math.floor(Math.max(0, lt - delay) / rate);
  }

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Marker strips and underlines go behind or below the words they belong to.
  const runs: { x: number; w: number; y: number; last: number; text: string }[] = [];
  if (hl.size) {
    L.lines.forEach((l, li) => {
      const on = l.tokens.filter((t) => hl.has(t.index));
      if (!on.length) return;
      const first = on[0];
      const last = on[on.length - 1];
      runs.push({ x: lineX[li] + first.x, w: last.x + last.w - first.x, y: y + li * L.lineHeight, last: last.index, text: on.map((t) => t.text).join(" ") });
    });
  }
  // How far the marked letters really go above and below their line, so that no vowel sign or tail hangs out of the box.
  const reach = { up: 0, down: 0 };
  if (style === "marker" || style === "tape" || style === "pill" || style === "box")
    for (const r of runs) {
      setFont(ctx, r.text, spec, L.size);
      const m = ctx.measureText(r.text);
      reach.up = Math.max(reach.up, (m.actualBoundingBoxAscent || 0) + L.size * 0.05);
      reach.down = Math.max(reach.down, (m.actualBoundingBoxDescent || 0) + L.size * 0.05);
    }
  const runP = (r: { last: number }) => ease.outExpo(span(lt, delay + (mode === "none" ? 0 : r.last * stagger + 0.32), 0.6));
  if (style === "marker")
    for (const r of runs) {
      const p = runP(r);
      const by = r.y + baseline(b.raw, spec, L.size, L.lineHeight);
      ctx.fillStyle = pal.hlBg;
      ctx.beginPath();
      const top = by - Math.max(L.size * (isBn ? 0.62 : 0.56), reach.up);
      const bot = by + Math.max(L.size * (isBn ? 0.24 : 0.13), reach.down);
      ctx.moveTo(r.x - L.size * 0.1, top + 5);
      ctx.lineTo(r.x - L.size * 0.1 + (r.w + L.size * 0.2) * p, top - 3);
      ctx.lineTo(r.x - L.size * 0.13 + (r.w + L.size * 0.24) * p, bot);
      ctx.lineTo(r.x - L.size * 0.13, bot + 5);
      ctx.fill();
    }

  const flow: Flow = { x, w: b.w, t: env.t };
  const drawTokens = (inverse: boolean) => {
    let left = budget;
    for (const tk of tokens) {
      const on = hl.has(tk.index);
      if (inverse ? !on : on && style === "tape") continue;
      const tx = lineX[tk.line] + tk.x;
      const top = y + tk.line * L.lineHeight;
      const by = top + baseline(tk.text, spec, L.size, L.lineHeight);
      let str = tk.text;
      if (typing) {
        const g = graphemes(tk.text);
        if (left <= 0) break;
        str = g.slice(0, left).join("");
        left -= g.length;
      }
      let ps: Pose;
      if (mode === "none" || typing) ps = { a: 1, dx: 0, dy: 0, s: 1, rot: 0, reveal: 1 };
      else if (mode === "soft") {
        const p = span(lt, delay + tk.line * 0.07, 0.6);
        ps = { a: ease.outCubic(p), dx: 0, dy: (1 - ease.outExpo(p)) * Math.min(34, L.size * 0.7), s: 1, rot: 0, reveal: 1 };
      } else ps = pose(theme.motion.preset, lt, delay + tk.index * stagger, tk.index, L.size, L.lineHeight, tk.line);
      if (ps.a <= 0.003) continue;

      let c = color;
      if (on && !inverse && (style === "color" || style === "glow" || style === "scribble" || style === "gradient")) c = pal.accent;
      if (on && (inverse || style === "marker")) c = pal.hlText;
      if (ps.flash && !inverse) c = pal.accent;

      ctx.save();
      ctx.globalAlpha *= clamp(ps.a);
      if (ps.clip === "line") {
        ctx.beginPath();
        ctx.rect(tx - L.size, top - L.lineHeight * 0.08, tk.w + L.size * 2, L.lineHeight * 1.16);
        ctx.clip();
      } else if (ps.clip === "wipe") {
        ctx.beginPath();
        ctx.rect(tx - 10, top - L.lineHeight * 0.3, (tk.w + 20) * ps.reveal, L.lineHeight * 1.6);
        ctx.clip();
      }
      ctx.translate(ps.dx, ps.dy);
      const go = () => {
        setFont(ctx, tk.text, spec, L.size);
        const paint = () => paintWord(ctx, str, tx, by, L.size, c, theme, inverse || !!o.plain || mode !== "title", flow);
        if (ps.ghost) {
          const base = ctx.globalAlpha;
          ctx.fillStyle = c;
          for (let k = 4; k >= 1; k--) {
            ctx.globalAlpha = (base * 0.3) / k;
            ctx.fillText(str, tx + ps.ghost * k, by);
            if (ps.both) ctx.fillText(str, tx - ps.ghost * k, by);
          }
          ctx.globalAlpha = base * (ps.both ? 0.55 + 0.45 * ps.a : 1);
        }
        if (ps.split) {
          const base = ctx.globalAlpha;
          ctx.globalAlpha = base * 0.85;
          ctx.fillStyle = "#ff2e63";
          ctx.fillText(str, tx - ps.split, by);
          ctx.fillStyle = "#19e3ff";
          ctx.fillText(str, tx + ps.split, by);
          ctx.globalAlpha = base;
        }
        if (ps.letters !== undefined) cascade(ctx, str, tx, top, tk.w, L.size, L.lineHeight, ps.letters, paint);
        else paint();
        if (typing) caret = { x: tx + ctx.measureText(str).width, y: top };
      };
      if (ps.sx !== undefined || ps.sy !== undefined || ps.skew || ps.s !== 1 || ps.rot) {
        const px = tx + tk.w * (ps.px ?? 0.5);
        const py = top + L.lineHeight * (ps.py ?? 0.5);
        ctx.translate(px, py);
        ctx.rotate(ps.rot);
        ctx.transform(1, 0, ps.skew ?? 0, 1, 0, 0);
        ctx.scale(ps.s * (ps.sx ?? 1), ps.s * (ps.sy ?? 1));
        ctx.translate(-px, -py);
      }
      go();
      ctx.restore();
    }
  };
  const engine = mode === "title" && !o.plain && theme.type.solid ? solid() : null;
  if (engine && theme.type.solid) {
    engine.words(
      ctx,
      tokens.map((tk) => ({
        text: tk.text, x: lineX[tk.line] + tk.x, by: y + tk.line * L.lineHeight + baseline(tk.text, spec, L.size, L.lineHeight), w: tk.w, index: tk.index, line: tk.line, accent: hl.has(tk.index),
        since: lt - delay - tk.index * stagger,
      })),
      spec, L.size, L.lineHeight, theme.type.solid, { text: color, accent: pal.accent },
      { W: env.W, H: env.H, t: env.t, look: env.look, power: POWER[env.project.options.energy] },
    );
    ctx.restore();
    return delay + tokens.length * stagger + 1;
  }
  drawTokens(false);

  // A filled highlight sweeps across and flips the words to the contrasting colour as it passes.
  if (style === "pill" || style === "box")
    for (const r of runs) {
      const p = runP(r);
      if (p <= 0) continue;
      const pad = L.size * (style === "pill" ? 0.17 : 0.11);
      const inset = L.lineHeight * (isBn ? 0.05 : 0.0);
      const by = baseline(b.raw, spec, L.size, L.lineHeight);
      const from = Math.max(-0.12 * L.lineHeight, Math.min(inset, by - reach.up));
      const to = Math.min(1.12 * L.lineHeight, Math.max(L.lineHeight - inset, by + reach.down));
      ctx.save();
      roundRect(ctx, r.x - pad, r.y + from, (r.w + pad * 2) * p, to - from, style === "pill" ? L.lineHeight * 0.3 : 6);
      ctx.fillStyle = pal.hlBg;
      ctx.fill();
      ctx.clip();
      drawTokens(true);
      ctx.restore();
    }
  // A strip of tape slaps on at an angle and carries the words with it.
  if (style === "tape")
    for (const r of runs) {
      const q = span(lt, delay + (mode === "none" ? -1 : r.last * stagger + 0.1), 0.55);
      if (q <= 0) continue;
      const pad = L.size * 0.16;
      const by = baseline(b.raw, spec, L.size, L.lineHeight);
      const from = Math.max(-0.05 * L.lineHeight, Math.min(L.lineHeight * (isBn ? 0.06 : 0.02), by - reach.up));
      const to = Math.min(1.05 * L.lineHeight, Math.max(L.lineHeight * (isBn ? 0.96 : 0.98), by + reach.down));
      const top = r.y + from;
      const h = to - from;
      faded(ctx, clamp(q * 6), () =>
        around(ctx, r.x + r.w / 2, r.y + L.lineHeight / 2, 1.5 - 0.5 * ease.outBack(q), -0.035 + (1 - ease.outCubic(q)) * 0.12, () => {
          ctx.fillStyle = pal.hlBg;
          ctx.beginPath();
          const x0 = r.x - pad;
          const x1 = r.x + r.w + pad;
          ctx.moveTo(x0, top);
          ctx.lineTo(x1, top);
          for (let i = 1; i <= 6; i++) ctx.lineTo(x1 + (i % 2 ? -L.size * 0.045 : 0), top + (h * i) / 6);
          ctx.lineTo(x0, top + h);
          for (let i = 5; i >= 1; i--) ctx.lineTo(x0 + (i % 2 ? L.size * 0.045 : 0), top + (h * i) / 6);
          ctx.closePath();
          ctx.fill();
          for (const tk of tokens) {
            if (!hl.has(tk.index) || y + tk.line * L.lineHeight !== r.y) continue;
            setFont(ctx, tk.text, spec, L.size);
            ctx.fillStyle = pal.hlText;
            ctx.fillText(tk.text, lineX[tk.line] + tk.x, r.y + baseline(tk.text, spec, L.size, L.lineHeight));
          }
        }),
      );
    }
  // One loose pen loop around the words, drawn as if by hand.
  if (style === "circle")
    for (const r of runs) {
      const p = ease.inOutSine(span(lt, delay + (mode === "none" ? 0 : r.last * stagger + 0.35), 0.75));
      if (p <= 0) continue;
      const cx = r.x + r.w / 2;
      const cy = r.y + L.lineHeight * (isBn ? 0.54 : 0.5);
      const rx = r.w / 2 + L.size * 0.2;
      const ry = L.lineHeight * 0.55;
      ctx.strokeStyle = pal.accent;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(5, L.size * 0.055);
      ctx.beginPath();
      const n = 64;
      for (let i = 0; i <= n * p; i++) {
        const a = -2.2 + (i / n) * TAU * 1.12;
        const k = 1 + (i / n) * 0.07;
        ctx.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k + Math.cos(a) * L.size * 0.03);
      }
      ctx.stroke();
    }
  if (style === "underline" || style === "scribble")
    for (const r of runs) {
      const p = runP(r);
      if (p <= 0) continue;
      const uy = r.y + baseline(b.raw, spec, L.size, L.lineHeight) + L.size * (isBn ? 0.3 : 0.17);
      ctx.strokeStyle = pal.accent;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(5, L.size * 0.065);
      ctx.beginPath();
      if (style === "underline") {
        ctx.moveTo(r.x, uy);
        ctx.lineTo(r.x + r.w * p, uy);
      } else {
        const n = 28;
        for (let i = 0; i <= n * p; i++) {
          const q = i / n;
          ctx.lineTo(r.x + r.w * q, uy + Math.sin(q * 9 + 1) * L.size * 0.045 + (rnd(77, i) - 0.5) * 3);
        }
        if (p > 0.6) {
          const q0 = (p - 0.6) / 0.4;
          for (let i = 0; i <= n * q0; i++) ctx.lineTo(r.x + r.w * (1 - (i / n) * 0.72), uy + L.size * 0.13 + Math.sin((i / n) * 8) * L.size * 0.035);
        }
      }
      ctx.stroke();
    }

  if (typing && caret && Math.floor(lt * 2.4) % 2 === 0) {
    // Sits clear of a highlight box that may end on the last word.
    const c = caret as { x: number; y: number };
    ctx.fillStyle = pal.accent;
    ctx.fillRect(c.x + L.size * 0.24, c.y + L.lineHeight * 0.14, L.size * 0.12, L.lineHeight * 0.72);
  }
  ctx.restore();
  return delay + tokens.length * stagger + 0.5;
}

/* -------------------------------------------------------------------- cards */

export interface CardOptions {
  radius?: number;
  fill?: string;
  border?: string;
  emphasis?: boolean;
  bar?: boolean;
}

export function drawCard(env: Env, x: number, y: number, w: number, h: number, o: CardOptions = {}): void {
  const { ctx, theme } = env;
  const { palette: p, chrome } = theme;
  const r = Math.min(o.radius ?? chrome.radius, h / 2);
  const fill = o.fill ?? p.card;
  const border = o.border ?? (o.emphasis ? p.accent : p.cardBorder);
  ctx.save();
  switch (chrome.card) {
    case "glass": {
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
      g.addColorStop(0, "rgba(255,255,255,0.24)");
      g.addColorStop(0.5, "rgba(255,255,255,0.03)");
      g.addColorStop(1, "rgba(255,255,255,0.1)");
      ctx.fillStyle = g;
      ctx.fill();
      const e = ctx.createLinearGradient(x, y, x + w, y + h);
      e.addColorStop(0, o.emphasis ? border : "rgba(255,255,255,0.75)");
      e.addColorStop(0.5, o.emphasis ? border : "rgba(255,255,255,0.14)");
      e.addColorStop(1, o.emphasis ? border : "rgba(255,255,255,0.48)");
      ctx.strokeStyle = e;
      ctx.lineWidth = o.emphasis ? 4 : 2.4;
      ctx.stroke();
      break;
    }
    case "solid":
      ctx.shadowColor = theme.mode === "dark" ? "rgba(0,0,0,0.3)" : "rgba(40,40,60,0.14)";
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 14;
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill.startsWith("rgba") && theme.mode === "light" ? alpha(fill, 1.2) : fill;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = border;
      ctx.lineWidth = o.emphasis ? 4.5 : 2;
      ctx.stroke();
      break;
    case "outline": {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = o.emphasis ? 5 : 2.6;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = border;
      for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) ctx.fillRect(cx - 7, cy - 7, 14, 14);
      break;
    }
    case "gold":
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = o.emphasis ? 5 : 3;
      ctx.stroke();
      if (w > 60 && h > 60) {
        roundRect(ctx, x + 9, y + 9, w - 18, h - 18, Math.max(0, r - 6));
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      break;
    case "terminal":
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.shadowColor = alpha(p.accent, 0.7);
      ctx.shadowBlur = 24;
      ctx.strokeStyle = border;
      ctx.lineWidth = o.emphasis ? 4.5 : 2.6;
      ctx.stroke();
      ctx.shadowColor = "transparent";
      if (o.bar) {
        ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x + 34 + i * 30, y + 30, 9, 0, TAU);
          ctx.fill();
        });
      }
      break;
    case "paper":
      ctx.fillStyle = "rgba(34,37,43,0.92)";
      roundRect(ctx, x + 9, y + 10, w, h, r);
      ctx.fill();
      ctx.fillStyle = fill;
      roundRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.strokeStyle = o.emphasis ? p.accent : border;
      ctx.lineWidth = o.emphasis ? 6 : 3.6;
      ctx.stroke();
      break;
    case "comic":
      ctx.fillStyle = "#101418";
      roundRect(ctx, x + 13, y + 14, w, h, r);
      ctx.fill();
      ctx.fillStyle = o.fill ?? (o.emphasis ? p.accent : p.card);
      roundRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.strokeStyle = "#101418";
      ctx.lineWidth = 7;
      ctx.stroke();
      break;
    case "neon":
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.shadowColor = border;
      ctx.shadowBlur = 32;
      ctx.strokeStyle = border;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    case "pixel": {
      const s = 10;
      ctx.fillStyle = o.emphasis ? p.accent : border;
      ctx.fillRect(x + s, y, w - s * 2, h);
      ctx.fillRect(x, y + s, w, h - s * 2);
      ctx.fillStyle = fill;
      ctx.fillRect(x + s * 2, y + s, w - s * 4, h - s * 2);
      ctx.fillRect(x + s, y + s * 2, w - s * 2, h - s * 4);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x + s * 2, y + h - s * 2, w - s * 4, s);
      break;
    }
    case "chalk": {
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = o.emphasis ? p.accent : border;
      ctx.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        ctx.globalAlpha *= k ? 0.45 : 0.9;
        ctx.lineWidth = k ? 2 : 4;
        ctx.setLineDash(k ? [40, 7, 90, 5] : [170, 4, 60, 3]);
        roundRect(ctx, x + k * 4 - 2, y - k * 3 + 1, w + k * 2, h + k * 3, r + k * 5);
        ctx.stroke();
      }
      break;
    }
    case "brutal":
      ctx.fillStyle = o.emphasis ? p.accent : p.cardBorder;
      roundRect(ctx, x + 14, y + 14, w, h, r);
      ctx.fill();
      ctx.strokeStyle = p.cardBorder;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = fill;
      roundRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.stroke();
      break;
    case "liquid": {
      ctx.shadowColor = "rgba(20,24,70,0.26)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 18;
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.save();
      ctx.clip();
      // Light pools along the top lip and bounces back from the bottom edge.
      const top = ctx.createLinearGradient(0, y, 0, y + h);
      top.addColorStop(0, "rgba(255,255,255,0.5)");
      top.addColorStop(Math.min(0.5, 34 / h), "rgba(255,255,255,0.08)");
      top.addColorStop(0.72, "rgba(255,255,255,0)");
      top.addColorStop(1, "rgba(255,255,255,0.28)");
      ctx.fillStyle = top;
      ctx.fillRect(x, y, w, h);
      const gx = x + w * (mod(env.t * 0.13 + x / env.W, 1.7) - 0.35);
      const glare = ctx.createLinearGradient(gx, y, gx + w * 0.3, y + h * 0.3);
      glare.addColorStop(0, "rgba(255,255,255,0)");
      glare.addColorStop(0.5, "rgba(255,255,255,0.2)");
      glare.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glare;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      const rim = ctx.createLinearGradient(x, y, x + w, y + h);
      rim.addColorStop(0, "rgba(255,255,255,0.98)");
      rim.addColorStop(0.45, "rgba(255,255,255,0.22)");
      rim.addColorStop(1, "rgba(255,255,255,0.86)");
      ctx.strokeStyle = o.emphasis ? border : rim;
      ctx.lineWidth = o.emphasis ? 5 : 3;
      roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
      ctx.stroke();
      if (w > 60 && h > 40) {
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.5;
        roundRect(ctx, x + 8, y + 8, w - 16, h - 16, r - 7);
        ctx.stroke();
      }
      break;
    }
    case "cutout": {
      const lean = (rnd(191, Math.round(y)) - 0.5) * 0.03;
      ctx.shadowColor = "rgba(58,28,12,0.3)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 12;
      around(ctx, x + w / 2, y + h / 2, 1, lean + 0.012, () => {
        ctx.fillStyle = o.emphasis ? p.accent : p.cardBorder;
        roundRect(ctx, x - 7, y - 5, w + 14, h + 12, r + 4);
        ctx.fill();
      });
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = fill;
      roundRect(ctx, x, y, w, h, r);
      ctx.fill();
      break;
    }
    case "aura": {
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      const a = env.t * 0.8 + x * 0.002;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const R = Math.max(w, h) * 0.62;
      const g = ctx.createLinearGradient(cx - Math.cos(a) * R, cy - Math.sin(a) * R, cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      g.addColorStop(0, p.accent);
      g.addColorStop(0.35, alpha(p.accent2, 0.35));
      g.addColorStop(0.65, alpha(p.hlBg, 0.35));
      g.addColorStop(1, p.accent2);
      ctx.strokeStyle = g;
      ctx.shadowColor = alpha(p.accent, 0.75);
      ctx.shadowBlur = o.emphasis ? 44 : 26;
      ctx.lineWidth = o.emphasis ? 5 : 3;
      ctx.stroke();
      break;
    }
    case "slab": {
      // A thick tile. The side you see depends on where it stands, as it would for a camera in the middle.
      const dx = ((x + w / 2) / env.W - 0.5) * -34 + Math.sin(env.t * 0.8) * 5 + (env.look?.x ?? 0) * -16;
      const dy = 15 + ((y + h / 2) / env.H - 0.5) * -16 + (env.look?.y ?? 0) * -10;
      const flat = o.emphasis && !o.fill ? mix(fill.startsWith("rgba") ? alpha(fill, 1) : fill, p.accent, 0.16) : fill;
      const side = mix(flat, theme.type.solid?.shade ?? "#000000", theme.mode === "dark" ? 0.45 : 0.26);
      const n = 9;
      ctx.shadowColor = alpha(theme.type.solid?.shade ?? "#000000", 0.34);
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 20;
      for (let i = n; i >= 1; i--) {
        roundRect(ctx, x + (dx * i) / n, y + (dy * i) / n, w, h, r);
        ctx.fillStyle = side;
        ctx.fill();
        ctx.shadowColor = "transparent";
      }
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = flat;
      ctx.fill();
      const shine = ctx.createLinearGradient(x, y, x, y + h);
      shine.addColorStop(0, "rgba(255,255,255,0.2)");
      shine.addColorStop(0.45, "rgba(255,255,255,0)");
      ctx.fillStyle = shine;
      ctx.fill();
      if (o.emphasis) {
        ctx.strokeStyle = border;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      break;
    }
    case "flat":
      if (o.fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);
      }
      ctx.fillStyle = border;
      ctx.fillRect(x, y, w, o.emphasis ? 7 : 3);
      ctx.fillRect(x, y + h - 1.5, w, 1.5);
      break;
  }
  ctx.restore();
}

/* ------------------------------------------------------------- icon badges */

export function drawBadge(env: Env, name: string, cx: number, cy: number, size: number, delay = 0): void {
  const { ctx, theme, lt, t } = env;
  const p = theme.palette;
  const enter = span(lt, delay, 0.8);
  if (enter <= 0) return;
  const kind = theme.chrome.icon;
  const engine = kind === "solid" ? solid() : null;
  if (engine && theme.type.solid) {
    engine.icon(ctx, name, cx, cy, size, theme.type.solid, p.accent, lt - delay, { W: env.W, H: env.H, t, look: env.look, power: POWER[env.project.options.energy] });
    return;
  }
  const s = kind === "pixel" ? Math.ceil(enter * 5) / 5 : ease.spring(enter);
  const draw = ease.inOutCubic(span(lt, delay + 0.15, 0.9));
  const floaty = Math.sin(t * 1.3) * 5;
  const r = size / 2;
  const icon = (color: string, k = 0.52, stroke = 1.9) => drawIcon(ctx, name, cx, cy, size * k, { color, stroke, draw });
  faded(ctx, clamp(enter * 4), () => {
    ctx.translate(0, kind === "pixel" ? 0 : floaty);
    around(ctx, cx, cy, s, kind === "sticker" ? -0.09 + (1 - s) * 0.6 : 0, () => {
      switch (kind) {
        case "glass-tile":
          drawCard(env, cx - r, cy - r, size, size, { radius: size * 0.26 });
          icon("#ffffff");
          break;
        case "circle": {
          const pulse = (t * 0.55) % 1;
          ctx.strokeStyle = alpha(p.accent, 0.45 * (1 - pulse));
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, r * (1 + pulse * 0.42), 0, TAU);
          ctx.stroke();
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, TAU);
          ctx.fill();
          icon(onColor(p.accent));
          break;
        }
        case "ring":
          ctx.strokeStyle = p.accent;
          ctx.fillStyle = alpha(p.accent, 0.1);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, TAU);
          ctx.fill();
          if (theme.type.effect === "glow" || theme.type.effect === "chrome") {
            ctx.shadowColor = p.accent;
            ctx.shadowBlur = 34;
          }
          ctx.stroke();
          ctx.shadowColor = "transparent";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([10, 12]);
          ctx.lineDashOffset = -t * 14;
          ctx.beginPath();
          ctx.arc(cx, cy, r + 15, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
          icon(p.accent, 0.5, 1.7);
          break;
        case "square":
          roundRect(ctx, cx - r, cy - r, size, size, theme.chrome.radius ? size * 0.22 : 0);
          if (theme.chrome.card === "outline") {
            ctx.fillStyle = p.card;
            ctx.fill();
            ctx.strokeStyle = p.accent;
            ctx.lineWidth = 3.4;
            ctx.stroke();
            icon(p.accent);
          } else {
            ctx.fillStyle = p.accent;
            ctx.fill();
            icon(onColor(p.accent));
          }
          break;
        case "sticker":
          ctx.fillStyle = "rgba(50,40,20,0.2)";
          ctx.beginPath();
          ctx.arc(cx + 6, cy + 10, r, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, TAU);
          ctx.fill();
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.86, 0, TAU);
          ctx.fill();
          icon(onColor(p.accent), 0.5, 2.1);
          break;
        case "orb": {
          ctx.shadowColor = alpha(p.accent, 0.85);
          ctx.shadowBlur = 60;
          ctx.fillStyle = flowing(ctx, theme, { x: cx - r, w: size, t: t * 2 });
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, TAU);
          ctx.fill();
          ctx.shadowColor = "transparent";
          const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.05, cx, cy, r);
          g.addColorStop(0, "rgba(255,255,255,0.75)");
          g.addColorStop(0.35, "rgba(255,255,255,0.08)");
          g.addColorStop(1, "rgba(8,4,40,0.5)");
          ctx.fillStyle = g;
          ctx.fill();
          icon("#ffffff", 0.5, 2);
          break;
        }
        case "brutal":
          around(ctx, cx, cy, 1, -0.1 + Math.sin(t * 1.6) * 0.03, () => {
            ctx.fillStyle = p.cardBorder;
            ctx.fillRect(cx - r * 0.88 + 14, cy - r * 0.88 + 14, size * 0.88, size * 0.88);
            ctx.fillStyle = p.accent2;
            ctx.fillRect(cx - r * 0.88, cy - r * 0.88, size * 0.88, size * 0.88);
            ctx.strokeStyle = p.cardBorder;
            ctx.lineWidth = 7;
            ctx.strokeRect(cx - r * 0.88, cy - r * 0.88, size * 0.88, size * 0.88);
            icon(onColor(p.accent2), 0.56, 2.3);
          });
          break;
        case "solid":
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.94, 0, TAU);
          ctx.fill();
          icon(onColor(p.accent), 0.54, 2.4);
          break;
        case "tint":
          roundRect(ctx, cx - r, cy - r, size, size, size * 0.28);
          ctx.fillStyle = alpha(p.accent, theme.mode === "dark" ? 0.22 : 0.14);
          ctx.fill();
          icon(p.accent, 0.52, 2);
          break;
        case "terminal":
          drawCard(env, cx - r, cy - r, size, size, { radius: 18 });
          icon(p.accent, 0.56, 1.7);
          break;
        case "pixel":
          drawCard(env, cx - r, cy - r, size, size, { fill: p.accent });
          drawIcon(ctx, name, cx, cy, size * 0.54, { color: "#ffffff", stroke: 2.8 });
          break;
        case "doodle":
          ctx.strokeStyle = alpha(p.text, 0.85);
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            const upto = Math.floor(44 * draw);
            for (let i = 0; i <= upto; i++) {
              const a = (i / 40) * TAU - 1.4 + k * 0.3;
              const rr = r * (1 + (rnd(171 + k, i) - 0.5) * 0.05 + k * 0.045);
              ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.94);
            }
            ctx.stroke();
          }
          icon(p.accent, 0.56, 1.6);
          break;
        case "burst": {
          const n = 14;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(t * 2) * 0.05);
          for (const [off, fill] of [[12, "#101418"], [0, p.accent]] as const) {
            ctx.beginPath();
            for (let i = 0; i < n * 2; i++) {
              const a = (i / (n * 2)) * TAU;
              const rr = i % 2 ? r * 0.86 : r * (1.2 + rnd(181, i) * 0.26);
              ctx.lineTo(Math.cos(a) * rr + off, Math.sin(a) * rr + off);
            }
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.lineJoin = "round";
            ctx.lineWidth = 8;
            ctx.strokeStyle = "#101418";
            ctx.stroke();
          }
          ctx.restore();
          icon("#101418", 0.6, 2.4);
          break;
        }
        default:
          icon(p.accent, 0.86, 1.5);
      }
    });
  });
}

/** Cover-fits a picture into a box, with an optional slow push-in. */
export function drawCover(ctx: Ctx, img: ImageBitmap | HTMLImageElement, b: Box, zoom = 1): void {
  const iw = img.width;
  const ih = img.height;
  if (!iw || !ih) return;
  const s = Math.max(b.w / iw, b.h / ih) * zoom;
  ctx.drawImage(img, b.x + (b.w - iw * s) / 2, b.y + (b.h - ih * s) / 2, iw * s, ih * s);
}

export { lerp };
