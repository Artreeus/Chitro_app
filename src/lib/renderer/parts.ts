import { cuesFor } from "./cues";
import { drawBadge, drawBlock, drawCard, drawCover, onColor, text, type TextBlock } from "./draw";
import type { HitKind } from "../play/state";
import type { Env } from "./env";
import { cardFits } from "./picture";
import { around, clamp, ease, faded, roundRect, span } from "./math";

/** Building blocks that every scene layout shares: stacking, headlines, supporting text, pictures. */
export const digits = (env: Env, n: number) => (env.bn ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(n));
export const isTall = (e: Env) => e.H > e.W;
export const isWide = (e: Env) => e.W > e.H;
export const alignOf = (e: Env) => e.theme.type.align;

/* ------------------------------------------------------------ stacking */

export interface Part {
  h: number;
  gap?: number;
  draw: (y: number) => void;
}
/** Stacks parts as one group and centres it, a touch above the middle in tall frames. */
export function stack(env: Env, parts: (Part | null)[], box = env.box): void {
  const list = parts.filter((p): p is Part => !!p);
  const total = list.reduce((n, p, i) => n + p.h + (i ? (p.gap ?? 40) : 0), 0);
  let y = box.y + Math.max(0, (box.h - total) * (isTall(env) ? 0.47 : 0.5));
  list.forEach((p, i) => {
    if (i) y += p.gap ?? 40;
    p.draw(y);
    y += p.h;
  });
}

export function tilted(env: Env, cx: number, cy: number, fn: () => void): void {
  const a = (env.theme.type.tilt * Math.PI) / 180;
  if (!a) return fn();
  around(env.ctx, cx, cy, 1, a, fn);
}

export function headline(env: Env, o: { max: number; w?: number; h?: number; delay?: number; lines?: number; x?: number; raw?: string; align?: "left" | "center" }): (Part & { block: TextBlock }) | null {
  const { scene, theme, box } = env;
  const raw = o.raw ?? scene.headline;
  if (!raw.trim()) return null;
  const w = o.w ?? box.w;
  const x = o.x ?? box.x;
  const block = text(env, raw, theme.type.display, { maxWidth: w, maxHeight: o.h ?? box.h * 0.5, max: o.max, min: 40, maxLines: o.lines, emphasis: scene.highlight, emphasisPad: { pill: 0.17, box: 0.13, marker: 0.06, tape: 0.17, circle: 0.2 }[theme.type.highlight as string] });
  // Hand-drawn and ruled underlines hang below the last line and need their own space.
  const tail = scene.highlight && (theme.type.highlight === "scribble" || theme.type.highlight === "underline") ? block.size * 0.24 : 0;
  return {
    block,
    h: block.h + tail,
    draw: (y) => tilted(env, x + w / 2, y + block.h / 2, () => drawBlock(env, block, x, y, { align: o.align ?? alignOf(env), delay: o.delay ?? 0.1, highlight: scene.highlight, motion: "title" })),
  };
}

export function subtitle(env: Env, o: { raw?: string; max?: number; w?: number; x?: number; delay?: number; gap?: number; align?: "left" | "center" } = {}): Part | null {
  const { scene, theme, box, ctx } = env;
  const raw = o.raw ?? scene.subtitle;
  if (!raw.trim()) return null;
  const w = o.w ?? box.w;
  const x = o.x ?? box.x;
  const boxed = theme.chrome.card === "comic";
  const pad = boxed ? 30 : 0;
  const block = text(env, raw, theme.type.body, { maxWidth: w - pad * 2, maxHeight: box.h * 0.26, max: o.max ?? 52, min: 28 });
  const align = o.align ?? alignOf(env);
  const delay = o.delay ?? 0.55;
  return {
    h: block.h + pad * 1.2,
    gap: o.gap ?? 34,
    draw: (y) => {
      if (boxed) {
        const bw = block.layout.width + pad * 2;
        const bx = align === "center" ? x + (w - bw) / 2 : x;
        const p = ease.spring(span(env.lt, delay, 0.6));
        around(ctx, bx + bw / 2, y + block.h / 2, p, 0.02, () => {
          drawCard(env, bx, y, bw, block.h + pad * 1.2, { fill: theme.palette.accent });
          drawBlock(env, block, x + pad, y + pad * 0.6, { align, color: "#101418", motion: "none" });
        });
      } else drawBlock(env, block, x, y, { align, color: theme.palette.muted, delay });
    },
  };
}

export const cardOf = ({ scene, images, W, H }: Env) => (scene.imageId && scene.imageMode === "card" && cardFits(scene.layout, W, H) ? images.get(scene.imageId) : undefined);

/** The scene's picture when it has one, its icon badge otherwise. */
export function visual(env: Env, size: number, o: { cx?: number; delay?: number; w?: number } = {}): Part | null {
  const { scene, box, lt, ctx, dur } = env;
  const left = alignOf(env) === "left";
  const img = cardOf(env);
  if (img) {
    const w = o.w ?? Math.min(box.w, isTall(env) ? 860 : 620);
    const h = Math.min(w * 0.7, box.h * 0.46);
    const x = o.cx !== undefined ? o.cx - w / 2 : left ? box.x : box.x + (box.w - w) / 2;
    return {
      h,
      draw: (y) => {
        const p = ease.outExpo(span(lt, o.delay ?? 0, 0.8));
        faded(ctx, p, () => {
          around(ctx, x + w / 2, y + h / 2, 0.86 + 0.14 * p, 0, () => {
            drawCard(env, x - 10, y - 10, w + 20, h + 20, { radius: Math.min(env.theme.chrome.radius, 48) });
            ctx.save();
            roundRect(ctx, x, y, w, h, Math.max(0, Math.min(env.theme.chrome.radius, 48) - 8));
            ctx.clip();
            drawCover(ctx, img, { x, y, w, h }, 1 + 0.07 * clamp(lt / dur));
            ctx.restore();
          });
        });
      },
    };
  }
  if (!scene.icon) return null;
  const cx = o.cx ?? (left ? box.x + size / 2 : box.x + box.w / 2);
  return { h: size, draw: (y) => drawBadge(env, scene.icon, cx, y + size / 2, size, o.delay ?? 0) };
}

export const itemDelay = (env: Env, n: number, i: number, first = 0.5) => first + i * clamp((env.dur * 0.62 - first) / Math.max(1, n), 0.16, 1.2);
/** Items appear as the voice says them. When it never does, they follow an even rhythm. */
export const arrivals = (env: Env, items: string[], even = (i: number) => itemDelay(env, items.length, i)): number[] => cuesFor(env.scene, env.project.words, items) ?? items.map((_, i) => even(i));

/** Several strings at one shared size, so a list never looks ragged. */
export function uniform(env: Env, raws: string[], w: number, h: number, max: number, spec = env.theme.type.body, lines = 3): TextBlock[] {
  const o = { maxWidth: w, maxHeight: h, max, min: 24, maxLines: lines };
  const size = raws.reduce((m, r) => Math.min(m, text(env, r, spec, o).size), max);
  return raws.map((r) => text(env, r, spec, { ...o, max: size, min: Math.min(24, size) }));
}

/** Marks a place that reacts to a tap while the video is played. Follows the camera that is active. */
export function touch(env: Env, kind: HitKind, index: number, label: string, x: number, y: number, w: number, h: number): void {
  if (!env.play) return;
  const m = env.ctx.getTransform();
  const at = (px: number, py: number) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f];
  const all = [at(x, y), at(x + w, y), at(x, y + h), at(x + w, y + h)];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  env.play.hits.push({ kind, index, label, x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top });
}

/** Editor only: some words that were not drawn as a plain block still report where they stand. */
export function mark(env: Env, raw: string, x: number, y: number, w: number, h: number): void {
  if (!env.regions || !raw) return;
  const m = env.ctx.getTransform();
  const xs = [x, x + w].flatMap((px) => [y, y + h].map((py) => m.a * px + m.c * py + m.e));
  const ys = [x, x + w].flatMap((px) => [y, y + h].map((py) => m.b * px + m.d * py + m.f));
  env.regions.push({ raw, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
}

/** Accent text on a light card can be too pale. Fall back to the card's own text colour. */
export function readable(env: Env, accent: string): string {
  const { card } = env.theme.palette;
  const lightCard = card.startsWith("#") ? onColor(card) === "#101418" : env.theme.mode === "light" || env.theme.chrome.card === "comic";
  return lightCard && onColor(accent) === "#101418" ? env.theme.palette.cardText : accent;
}
