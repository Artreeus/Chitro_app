import type { Layer } from "../themes/types";
import { fontEpoch } from "./fonts";
import { TAU, type Ctx } from "./math";

/** What every background painter knows, and the few shapes they share. */
export interface BgInfo {
  W: number;
  H: number;
  t: number;
  lang: "en" | "bn";
  handle: string;
  /** Which scene is showing, moving smoothly to the next number during a transition. */
  k: number;
  /** The scene's key words, for backgrounds made of type. */
  word: string;
  /** How lively the camera is. */
  power?: number;
  look?: { x: number; y: number };
}
export type Painter = (ctx: Ctx, b: BgInfo, l: Layer) => void;

/* ------------------------------------------------------------ static cache */

type Surface = { canvas: OffscreenCanvas | HTMLCanvasElement; px: number };
const surfaces = new Map<string, Surface>();
const BUDGET = 44_000_000;

/** Something painted once and kept, as sharp as the frame needs it. */
export function sheet(ctx: Ctx, key: string, W: number, H: number, paint: (c: Ctx) => void): Surface["canvas"] {
  const m = ctx.getTransform();
  const scale = Math.min(2, Math.max(0.05, Math.hypot(m.a, m.b)));
  const w = Math.max(1, Math.round(W * scale));
  const h = Math.max(1, Math.round(H * scale));
  const id = `${key}|${w}x${h}|${fontEpoch()}`;
  let s = surfaces.get(id);
  if (!s) {
    const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
    const c = canvas.getContext("2d") as Ctx;
    c.scale(w / W, h / H);
    paint(c);
    s = { canvas, px: w * h };
    let total = s.px;
    for (const v of surfaces.values()) total += v.px;
    for (const [k, v] of surfaces) {
      if (total <= BUDGET) break;
      surfaces.delete(k);
      total -= v.px;
    }
  } else surfaces.delete(id);
  surfaces.set(id, s);
  return s.canvas;
}
export function cached(ctx: Ctx, key: string, W: number, H: number, paint: (c: Ctx) => void): void {
  ctx.drawImage(sheet(ctx, key, W, H, paint), 0, 0, W, H);
}

/* ------------------------------------------------------------------ shapes */

export const line = (ctx: Ctx, x1: number, y1: number, x2: number, y2: number) => {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};
export const disc = (ctx: Ctx, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
};
export const star = (ctx: Ctx, x: number, y: number, n: number, R: number, r: number, rot = 0) => {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
};
export const petal = (ctx: Ctx, len: number, wid: number) => {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid, -len * 0.35, wid * 0.8, -len * 0.8, 0, -len);
  ctx.bezierCurveTo(-wid * 0.8, -len * 0.8, -wid, -len * 0.35, 0, 0);
  ctx.closePath();
};
