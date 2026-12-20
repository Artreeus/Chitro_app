import { icons as lucide } from "lucide";
import { rnd, type Ctx } from "./math";

type Node = [string, Record<string, string | number | undefined>];

const kebab = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1-$2").replace(/([a-zA-Z])(\d)/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

let index: Map<string, Node[]> | null = null;
let names: string[] = [];

function build(): Map<string, Node[]> {
  if (index) return index;
  index = new Map();
  const seen = new Set<unknown>();
  for (const [name, node] of Object.entries(lucide)) {
    if (!Array.isArray(node)) continue;
    index.set(flat(name), node as unknown as Node[]);
    if (!seen.has(node) && !name.startsWith("Lucide") && !name.endsWith("Icon")) {
      seen.add(node);
      names.push(kebab(name));
    }
  }
  names = names.sort();
  return index;
}

export function iconNames(): string[] {
  build();
  return names;
}

/** Words people and language models use, mapped to a Lucide icon that exists. */
const ALIAS: Record<string, string> = {
  money: "banknote", cash: "banknote", taka: "banknote", idea: "lightbulb", time: "clock", love: "heart", warning: "triangle-alert",
  alert: "triangle-alert", success: "circle-check", check: "check", growth: "trending-up", chart: "chart-column", barchart: "chart-column",
  people: "users", team: "users", home: "house", phone: "smartphone", mobile: "smartphone", email: "mail", world: "globe", earth: "globe",
  education: "graduation-cap", school: "graduation-cap", question: "circle-help", helpcircle: "circle-question-mark", circlehelp: "circle-question-mark",
  fire: "flame", energy: "zap", speed: "gauge", secure: "shield-check", security: "shield-check", food: "utensils", sleep: "moon", health: "heart-pulse",
  target: "target", goal: "target", win: "trophy", winner: "trophy", write: "pen-line", read: "book-open", ai: "sparkles", robot: "bot",
  video: "video", sun: "sun", water: "droplets", tree: "tree-pine", nature: "leaf", travel: "plane", doctor: "stethoscope", work: "briefcase",
  law: "scale", mosque: "moon-star", pray: "hand-heart", flag: "flag", language: "languages", history: "landmark", subscribe: "bell", like: "thumbs-up",
};

export function resolveIcon(name: string): Node[] {
  const map = build();
  const key = flat(name || "sparkles");
  const alias = ALIAS[key];
  return map.get(key) ?? (alias ? map.get(flat(alias)) : undefined) ?? map.get("sparkles") ?? [];
}

export function iconExists(name: string): boolean {
  const key = flat(name);
  return build().has(key) || key in ALIAS;
}

const paths = new Map<string, Path2D[]>();

function toPaths(name: string): Path2D[] {
  const hit = paths.get(name);
  if (hit) return hit;
  const n = (v: string | number | undefined, d = 0) => (v === undefined ? d : Number(v));
  const out = resolveIcon(name).map(([tag, a]) => {
    if (tag === "path") return new Path2D(String(a.d));
    const p = new Path2D();
    if (tag === "circle") p.arc(n(a.cx), n(a.cy), n(a.r), 0, Math.PI * 2);
    else if (tag === "ellipse") p.ellipse(n(a.cx), n(a.cy), n(a.rx), n(a.ry), 0, 0, Math.PI * 2);
    else if (tag === "line") {
      p.moveTo(n(a.x1), n(a.y1));
      p.lineTo(n(a.x2), n(a.y2));
    } else if (tag === "rect") {
      const r = n(a.rx, n(a.ry));
      p.roundRect(n(a.x), n(a.y), n(a.width), n(a.height), r);
    } else if (tag === "polyline" || tag === "polygon") {
      const pts = String(a.points).trim().split(/[\s,]+/).map(Number);
      for (let i = 0; i < pts.length; i += 2) {
        if (i === 0) p.moveTo(pts[0], pts[1]);
        else p.lineTo(pts[i], pts[i + 1]);
      }
      if (tag === "polygon") p.closePath();
    }
    return p;
  });
  paths.set(name, out);
  return out;
}

export interface IconOptions {
  color: string;
  stroke?: number;
  /** 0..1 draws the strokes on, like a pen. */
  draw?: number;
  /** Hand-drawn wobble seed. */
  wobble?: number;
}

export function drawIcon(ctx: Ctx, name: string, cx: number, cy: number, size: number, o: IconOptions): void {
  const p = o.draw ?? 1;
  if (p <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (o.wobble) ctx.rotate((rnd(o.wobble, 3) - 0.5) * 0.06);
  ctx.scale(size / 24, size / 24);
  ctx.translate(-12, -12);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.stroke ?? 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const list = toPaths(name);
  list.forEach((path, i) => {
    const local = Math.min(1, Math.max(0, p * (1 + 0.25 * (list.length - 1)) - i * 0.25));
    if (local <= 0) return;
    ctx.setLineDash(local < 1 ? [local * 64, 200] : []);
    ctx.stroke(path);
  });
  ctx.restore();
}
