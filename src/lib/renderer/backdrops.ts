import type { LayerKind } from "../themes/types";
import { TAU, alpha, clamp, ease, lerp, mix, mod, rnd, roundRect, type Ctx } from "./math";
import { cached, disc, line, petal, star, type Painter } from "./paint";
import { solid } from "./solid";
import { hasBengali } from "./text";

/** Backdrops of the modern themes. Like all painters, each is a pure function of time. */

type ModernKind = Extract<
  LayerKind,
  | "mesh" | "aurora" | "ripples" | "orb" | "glass-orbs" | "bento" | "marquee" | "shapes" | "paper-waves" | "shards"
  | "world" | "swiss" | "y2k" | "grain-sun" | "market" | "rickshaw" | "light-leak" | "film-grain" | "letterbox"
>;

const glow = (ctx: Ctx, x: number, y: number, r: number, color: string, W: number, H: number, hold = 0.45) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(hold, alpha(color, 0.45));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
};

/** A sum of sines that wanders like a share price and never repeats in view. */
const price = (i: number) => Math.sin(i * 0.21) * 0.34 + Math.sin(i * 0.083 + 1.3) * 0.46 + Math.sin(i * 0.57 + 4) * 0.12 + (rnd(301, i) - 0.5) * 0.2;

export const MODERN_LAYERS: Record<ModernKind, Painter> = {
  /** Large pools of colour that melt into each other and regroup on every cut. */
  mesh(ctx, { W, H, t, k }, l) {
    const sp = l.speed ?? 1;
    const M = Math.max(W, H);
    (l.points ?? []).forEach((p, i) => {
      const a = t * (0.26 + i * 0.03) * sp + i * 2.4 + k * 1.5;
      const x = (p.x + Math.sin(a) * 0.17) * W;
      const y = (p.y + Math.cos(a * 0.83) * 0.12) * H;
      glow(ctx, x, y, p.r * M * (0.78 + 0.08 * Math.sin(a * 1.3)), p.color, W, H, 0.4);
    });
  },

  aurora(ctx, { W, H, t, k }, l) {
    const colors = [l.color ?? "#3dffb5", l.color2 ?? "#4aa8ff", l.color3 ?? "#b15cff"];
    const n = 44;
    const w = W / n;
    ctx.globalCompositeOperation = "lighter";
    colors.forEach((c, b) => {
      const h = H * (0.52 + b * 0.08);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, alpha(c, 0));
      g.addColorStop(0.62, alpha(c, 0.42));
      g.addColorStop(0.8, alpha(c, 0.62));
      g.addColorStop(1, alpha(c, 0));
      ctx.fillStyle = g;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        const sway = Math.sin(x * 5.2 + t * (0.34 + b * 0.1) + b * 2 + k * 0.9) * 0.1 + Math.sin(x * 11 - t * 0.5 + b) * 0.035;
        const ray = 0.5 + 0.5 * Math.sin(x * 34 + Math.sin(t * 0.6 + b) * 3 + b * 1.7);
        const pool = Math.max(0, Math.sin(x * 3.1 + b * 2.1 + t * 0.12 + k * 0.7));
        ctx.save();
        ctx.globalAlpha = (l.opacity ?? 0.8) * pool * (0.45 + 0.55 * ray);
        ctx.translate(i * w, H * (-0.06 + b * 0.07 + sway));
        ctx.fillRect(0, 0, w + 1, h);
        ctx.restore();
      }
    });
    // Stars sit behind the curtains and twinkle.
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.14 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + rnd(311, i) * 1.4) + i), 3);
      disc(ctx, rnd(312, i) * W, rnd(313, i) * H, 1 + rnd(314, i) * 1.9);
      ctx.fill();
    }
  },

  ripples(ctx, { W, H, t }, l) {
    const cx = W / 2;
    const cy = H * (H > W ? 0.42 : 0.5);
    const R = Math.hypot(W, H) * 0.56;
    const n = l.count ?? 7;
    ctx.strokeStyle = l.color ?? "#fff";
    for (let i = 0; i < n; i++) {
      const p = mod(i / n + t * 0.035 * (l.speed ?? 1), 1);
      ctx.globalAlpha = (l.opacity ?? 0.2) * Math.sin(p * Math.PI);
      ctx.lineWidth = 2 + p * 5;
      disc(ctx, cx, cy, R * (0.12 + p * 0.95));
      ctx.stroke();
    }
  },

  /** A dark planet with light breaking over its edge. The middle stays calm for text. */
  orb(ctx, { W, H, t, k }, l) {
    const tall = H > W;
    const R = tall ? W * 1.05 : W * 0.72;
    const cx = W / 2 + Math.sin(k * 1.3) * W * 0.05;
    const cy = H * (tall ? 0.71 : 0.74) + R + Math.sin(t * 0.4) * 8;
    const c1 = l.color ?? "#7b5cff";
    const c2 = l.color2 ?? "#ff5ca8";
    const c3 = l.color3 ?? "#38d0ff";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const breathe = 0.86 + 0.14 * Math.sin(t * 0.9);
    [[c1, 0, 1.62, 0.75], [c2, -0.34, 1.4, 0.6], [c3, 0.34, 1.4, 0.6]].forEach(([c, off, s, a], i) => {
      const x = cx + (off as number) * W * (1 + 0.12 * Math.sin(t * 0.5 + i + k));
      const g = ctx.createRadialGradient(x, cy, R * 0.93, x, cy, R * (s as number));
      g.addColorStop(0, alpha(c as string, (a as number) * breathe));
      g.addColorStop(0.3, alpha(c as string, 0.24 * breathe));
      g.addColorStop(1, alpha(c as string, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });
    ctx.restore();
    const body = ctx.createRadialGradient(cx, cy - R, R * 0.05, cx, cy, R);
    body.addColorStop(0, mix("#06040f", c1, 0.24));
    body.addColorStop(0.5, "#06040f");
    body.addColorStop(1, "#030208");
    ctx.fillStyle = body;
    disc(ctx, cx, cy, R);
    ctx.fill();
    const rim = ctx.createLinearGradient(cx - W * 0.55, 0, cx + W * 0.55, 0);
    [[0, alpha(c2, 0)], [0.25, c2], [0.5, "#ffffff"], [0.75, c3], [1, alpha(c3, 0)]].forEach(([a, c]) => rim.addColorStop(a as number, c as string));
    ctx.strokeStyle = rim;
    ctx.shadowColor = c1;
    ctx.shadowBlur = 40;
    ctx.lineWidth = 5;
    disc(ctx, cx, cy, R);
    ctx.stroke();
    ctx.shadowColor = "transparent";
    // Sparks rise off the horizon.
    for (let i = 0; i < 26; i++) {
      const p = mod(rnd(321, i) + t * (0.05 + rnd(322, i) * 0.07), 1);
      const x = W * (0.08 + rnd(323, i) * 0.84);
      const edge = cy - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8;
      ctx.fillStyle = [c1, c2, c3, "#ffffff"][i % 4];
      disc(ctx, x + Math.sin(t + i) * 14, edge - p * H * 0.42, 1.6 + rnd(324, i) * 2.4);
      ctx.fill();
    }
  },

  "glass-orbs"(ctx, { W, H, t, k }, l) {
    const list = [[0.1, 0.13, 210], [0.94, 0.27, 150], [0.05, 0.62, 120], [0.93, 0.76, 250], [0.3, 0.95, 130], [0.7, 0.04, 90]];
    list.slice(0, l.count ?? 6).forEach(([px, py, r0], i) => {
      const r = r0 * (l.size ?? 1);
      const x = px * W + Math.sin(t * 0.36 + i * 1.9 + k * 1.2) * 46;
      const y = py * H + Math.cos(t * 0.3 + i * 2.3 + k) * 52;
      ctx.save();
      ctx.shadowColor = "rgba(40,30,110,0.28)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 26;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.5)");
      g.addColorStop(0.5, alpha([l.color, l.color2, l.color3][i % 3] ?? "#ffffff", 0.16));
      g.addColorStop(0.86, alpha([l.color2, l.color3, l.color][i % 3] ?? "#ffffff", 0.34));
      g.addColorStop(1, "rgba(255,255,255,0.7)");
      ctx.fillStyle = g;
      disc(ctx, x, y, r);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = r * 0.055;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.8, Math.PI * 1.12, Math.PI * 1.42);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = r * 0.035;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.84, Math.PI * 0.14, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    });
  },

  /** One big calm card for the scene, with small living tiles around it. */
  bento(ctx, { W, H, t, k }, l) {
    const tall = H > W;
    const square = H === W;
    const g = tall ? 24 : 22;
    const m = tall ? 34 : 34;
    const main = tall ? { y: 196, h: 1174 } : { y: 92, h: H - 92 - 236 };
    const hot = l.color3 ?? "#5b5bf6";
    const warm = l.color2 ?? "#ff8a4c";
    const tile = (x: number, y: number, w: number, h: number, i: number) => {
      const lift = Math.sin(t * 0.8 + i * 1.7) * 4;
      ctx.save();
      ctx.shadowColor = "rgba(30,34,70,0.1)";
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = i % 5 === 3 ? hot : (l.color ?? "#ffffff");
      roundRect(ctx, x, y + lift, w, h, 34);
      ctx.fill();
      ctx.restore();
      if (h < 90) return;
      const on = i % 5 === 3;
      const ink = on ? "#ffffff" : hot;
      const cx = x + w / 2;
      const cy = y + h / 2 + lift;
      ctx.save();
      roundRect(ctx, x, y + lift, w, h, 34);
      ctx.clip();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      switch (Math.floor(i + k + 0.5) % 5) {
        case 0: {
          const n = 6;
          for (let b = 0; b < n; b++) {
            const v = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.9 + b * 0.9 + i));
            ctx.fillStyle = b === 4 ? warm : alpha(ink, 0.28);
            const bw = (w * 0.6) / n;
            roundRect(ctx, x + w * 0.2 + b * bw, cy + h * 0.28 - h * 0.56 * v, bw * 0.6, h * 0.56 * v, 7);
            ctx.fill();
          }
          break;
        }
        case 1: {
          const r = Math.min(w, h) * 0.28;
          ctx.lineWidth = r * 0.36;
          ctx.strokeStyle = alpha(ink, 0.18);
          disc(ctx, cx, cy, r);
          ctx.stroke();
          ctx.strokeStyle = ink;
          ctx.beginPath();
          ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * (0.55 + 0.3 * Math.sin(t * 0.7 + i)));
          ctx.stroke();
          break;
        }
        case 2: {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 7;
          ctx.beginPath();
          for (let b = 0; b <= 14; b++) ctx.lineTo(x + w * (0.12 + (b / 14) * 0.76), cy - price(b + Math.floor(t * 1.2 + i * 9)) * h * 0.2 - (b / 14 - 0.5) * h * 0.24);
          ctx.stroke();
          break;
        }
        case 3: {
          const tw = Math.min(w * 0.5, 130);
          const th = tw * 0.54;
          const p = ease.inOutCubic(clamp(Math.sin(t * 1.1 + i) * 2 + 0.5));
          ctx.fillStyle = mix("#c9cede", on ? "#ffffff" : warm, p);
          roundRect(ctx, cx - tw / 2, cy - th / 2, tw, th, th / 2);
          ctx.fill();
          ctx.fillStyle = on && p > 0.5 ? hot : "#ffffff";
          disc(ctx, lerp(cx - tw / 2 + th / 2, cx + tw / 2 - th / 2, p), cy, th * 0.38);
          ctx.fill();
          break;
        }
        default:
          for (let b = 0; b < 3; b++) {
            ctx.fillStyle = [hot, warm, "#23c08b"][b];
            disc(ctx, cx + (b - 1) * Math.min(w, h) * 0.24, cy + Math.sin(t * 1.6 + b) * 5, Math.min(w, h) * 0.17);
            ctx.fill();
            ctx.strokeStyle = on ? hot : (l.color ?? "#ffffff");
            ctx.lineWidth = 7;
            ctx.stroke();
          }
      }
      ctx.restore();
    };
    const row = (y: number, h: number, parts: number[], base: number) => {
      const total = parts.reduce((a, b) => a + b, 0);
      const room = W - m * 2 - g * (parts.length - 1);
      let x = m;
      parts.forEach((p, i) => {
        const w = (room * p) / total;
        tile(x, y, w, h, base + i);
        x += w + g;
      });
    };
    if (tall) {
      row(-70, 242, [2, 1.2, 1.6], 1);
      row(main.y + main.h + g, 196, [1.2, 1.8, 1], 5);
      row(main.y + main.h + g * 2 + 196, 250, [1.7, 1, 1.3], 8);
      row(main.y + main.h + g * 3 + 446, 200, [1, 1.4, 1.1], 12);
    } else {
      row(-90, 160, square ? [1, 1.4, 1] : [1, 1.5, 1, 1.3, 1], 1);
      row(main.y + main.h + g, 214, square ? [1.3, 1, 1.2] : [1.2, 1, 1.5, 1, 1.2], 6);
    }
    ctx.save();
    ctx.shadowColor = "rgba(30,34,70,0.12)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = l.color ?? "#ffffff";
    roundRect(ctx, m, main.y, W - m * 2, main.h, 52);
    ctx.fill();
    ctx.restore();
  },

  /** Rows of the scene's own key words, rolling past at poster size. */
  marquee(ctx, { W, H, t, word }, l) {
    const short = word.replace(/[.,!?।"“”]/g, "").split(/\s+/).slice(0, 3).join(" ") || "Chitro";
    const bn = hasBengali(short);
    const txt = bn ? short : short.toUpperCase();
    const size = l.size ?? 250;
    const rows = Math.ceil((H * 1.24) / (size * (bn ? 1.16 : 1.04))) + 1;
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.09);
    ctx.font = bn ? `800 ${size * 0.86}px "Anek Bangla", "Noto Sans Bengali", sans-serif` : `400 ${size}px "Anton", "Inter", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = l.color ?? "#000";
    ctx.globalAlpha = l.opacity ?? 0.1;
    const step = ctx.measureText(txt).width + size * 0.34;
    const L = Math.hypot(W, H);
    for (let r = 0; r < rows; r++) {
      const y = (r - (rows - 1) / 2) * size * (bn ? 1.16 : 1.04);
      const dir = r % 2 ? 1 : -1;
      const off = mod(dir * t * (52 + (r % 3) * 16) * (l.speed ?? 1) + r * 190, step);
      for (let x = -L / 2 - step + off; x < L / 2; x += step) {
        ctx.fillText(txt, x, y);
        disc(ctx, x - size * 0.17, y, size * 0.045);
        ctx.fill();
      }
    }
  },

  /** Loose geometry around the edges. `size` above 0 gives every shape an ink outline. */
  shapes(ctx, { W, H, t, k }, l) {
    const colors = [l.color ?? "#ff5c8a", l.color2 ?? "#ffd23f", l.color3 ?? "#2ec4b6"];
    const ink = l.size ?? 0;
    const spots = [[0.06, 0.08, 150], [0.95, 0.12, 170], [0.02, 0.42, 110], [0.99, 0.5, 130], [0.08, 0.8, 170], [0.93, 0.86, 190], [0.5, 0.02, 90], [0.46, 0.99, 120], [0.78, 0.985, 80]];
    ctx.globalAlpha = l.opacity ?? 1;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    spots.slice(0, l.count ?? 9).forEach(([px, py, s], i) => {
      const c = colors[i % 3];
      ctx.save();
      ctx.translate(px * W + Math.sin(t * 0.5 + i * 2) * 14 + Math.sin(k * 2 + i) * 34, py * H + Math.cos(t * 0.42 + i) * 16 + Math.cos(k * 1.7 + i * 2) * 34);
      ctx.rotate(t * (i % 2 ? 0.12 : -0.09) + i + k * 0.7);
      ctx.fillStyle = c;
      ctx.strokeStyle = ink ? "#101418" : c;
      ctx.lineWidth = ink || 1;
      const done = () => {
        ctx.fill();
        if (ink) ctx.stroke();
      };
      switch (i % 6) {
        case 0:
          disc(ctx, 0, 0, s * 0.6);
          done();
          break;
        case 1: {
          ctx.lineWidth = s * 0.2 + ink * 2;
          for (const pass of ink ? [0, 1] : [1]) {
            ctx.strokeStyle = pass ? c : "#101418";
            ctx.lineWidth = s * 0.2 + (pass ? 0 : ink * 2);
            ctx.beginPath();
            for (let j = 0; j <= 40; j++) ctx.lineTo((j / 40 - 0.5) * s * 2.1, Math.sin((j / 40) * TAU * 2.5) * s * 0.26);
            ctx.stroke();
          }
          break;
        }
        case 2:
          ctx.beginPath();
          for (let j = 0; j < 3; j++) ctx.lineTo(Math.cos((j / 3) * TAU) * s * 0.8, Math.sin((j / 3) * TAU) * s * 0.8);
          ctx.closePath();
          done();
          break;
        case 3:
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.8, 0, Math.PI);
          ctx.closePath();
          done();
          break;
        case 4: {
          const a = s * 0.22;
          ctx.beginPath();
          [[-a, -s * 0.7], [a, -s * 0.7], [a, -a], [s * 0.7, -a], [s * 0.7, a], [a, a], [a, s * 0.7], [-a, s * 0.7], [-a, a], [-s * 0.7, a], [-s * 0.7, -a], [-a, -a]].forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.closePath();
          done();
          break;
        }
        default:
          star(ctx, 0, 0, 8, s * 0.8, s * 0.52);
          done();
      }
      ctx.restore();
    });
    ctx.fillStyle = ink ? "#101418" : colors[1];
    for (const [ox, oy] of [[0.86, 0.3], [0.05, 0.6]])
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 5; c++) {
          disc(ctx, ox * W + c * 26, oy * H + r * 26 + Math.sin(t * 1.4 + c + r) * 3, 5);
          ctx.fill();
        }
  },

  /** Hills of cut paper. `points` gives one sheet each: y is its height, r its swell. */
  "paper-waves"(ctx, { W, H, t, k }, l) {
    const sheets = l.points ?? [];
    const sun = l.color ?? "#ffb84d";
    ctx.save();
    ctx.shadowColor = "rgba(80,30,10,0.28)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 12;
    const sx = W * (0.78 - 0.1 * Math.sin(k * 1.2));
    const sy = H * 0.13;
    for (let i = 2; i >= 0; i--) {
      ctx.fillStyle = mix(sun, "#ffffff", i * 0.28);
      disc(ctx, sx, sy + Math.sin(t * 0.5) * 8, 110 + i * 52 + Math.sin(t * 0.8 + i) * 5);
      ctx.fill();
    }
    ctx.fillStyle = l.color2 ?? "#ffffff";
    for (let i = 0; i < 3; i++) {
      const x = mod(rnd(331, i) * W * 1.5 + t * (14 + i * 7), W + 420) - 210;
      const y = H * (0.07 + i * 0.075);
      const s = 0.75 + rnd(332, i) * 0.6;
      ctx.beginPath();
      for (const [dx, dy, r] of [[-72, 0, 42], [-20, -28, 56], [44, -10, 48], [88, 8, 32]]) {
        ctx.moveTo(x + dx * s + r * s, y + dy * s);
        ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      }
      ctx.rect(x - 72 * s, y, 160 * s, 40 * s);
      ctx.fill();
    }
    sheets.forEach((p, i) => {
      const base = p.y * H;
      const drift = t * (0.1 + i * 0.05) + k * (0.5 + i * 0.25) + p.x * 6;
      ctx.shadowOffsetY = -12;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-60, H + 80);
      for (let j = 0; j <= 30; j++) {
        const x = (j / 30) * (W + 120) - 60;
        ctx.lineTo(x, base + Math.sin((x / W) * 4.4 + drift) * p.r * H + Math.sin((x / W) * 9 - drift * 1.4) * p.r * H * 0.28);
      }
      ctx.lineTo(W + 60, H + 80);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  },

  /** Slanted slabs and speed lines, racing one way and then the other. */
  shards(ctx, { W, H, t, k }, l) {
    const a = l.color ?? "#ff2e3b";
    const b = l.color2 ?? "#ffffff";
    const L = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.52);
    const slab = (y: number, h: number, c: string, op: number, speed: number, seed: number) => {
      const w = L * (0.5 + rnd(341, seed) * 0.4);
      const x = mod(rnd(342, seed) * L * 2 + t * speed + k * L * 0.4, L * 2 + w) - L - w;
      ctx.globalAlpha = op;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - h * 0.9, y + h);
      ctx.lineTo(x - h * 0.9, y + h);
      ctx.fill();
    };
    slab(-L * 0.42, L * 0.13, a, 0.9, 120, 1);
    slab(L * 0.29, L * 0.15, a, 0.85, -140, 2);
    // Kept thin and faint, because these two race behind the words.
    slab(-L * 0.24, L * 0.007, b, 0.4, 330, 3);
    slab(L * 0.235, L * 0.006, b, 0.3, -390, 4);
    slab(-L * 0.12, L * 0.24, a, 0.13, 60, 5);
    ctx.fillStyle = b;
    for (let i = 0; i < 22; i++) {
      const w = 90 + rnd(343, i) * 340;
      const x = mod(rnd(344, i) * L * 2 + t * (700 + rnd(345, i) * 900) * (i % 2 ? 1 : -1), L * 2) - L;
      ctx.globalAlpha = 0.06 + rnd(346, i) * 0.16;
      ctx.fillRect(x, (rnd(347, i) - 0.5) * L, w, 2 + rnd(348, i) * 4);
    }
    ctx.restore();
    // Halftone burst in two corners
    ctx.fillStyle = b;
    for (const [cx, cy, sx, sy] of [[W, 0, -1, 1], [0, H, 1, -1]])
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 9 - r; c++) {
          ctx.globalAlpha = 0.34 * (1 - (r + c) / 10);
          disc(ctx, cx + sx * (20 + c * 34), cy + sy * (20 + r * 34), 11 * (1 - (r + c) / 10));
          ctx.fill();
        }
  },

  /** International-style geometry: one circle, one bar, a strict grid. They change places on each cut. */
  swiss(ctx, { W, H, t, k }, l) {
    const c = l.color ?? "#e4002b";
    const ink = l.color2 ?? "#111111";
    const seat = (i: number) => [[0.88, 0.14], [0.1, 0.86], [0.92, 0.8], [0.12, 0.16]][mod(i, 4)];
    const i0 = Math.floor(k);
    const e = ease.inOutCubic(k - i0);
    const [ax, ay] = seat(i0);
    const [bx, by] = seat(i0 + 1);
    const R = Math.min(W, H) * 0.42;
    ctx.fillStyle = c;
    disc(ctx, lerp(ax, bx, e) * W, lerp(ay, by, e) * H, R * (1 + Math.sin(t * 0.8) * 0.02));
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.13;
    ctx.lineWidth = 2;
    const cols = H > W ? 4 : 8;
    for (let i = 1; i < cols; i++) line(ctx, (W * i) / cols, 0, (W * i) / cols, H);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    const bar = H * (0.16 + 0.08 * Math.sin(t * 0.5 + k));
    ctx.fillRect(0, H * 0.5 - bar / 2, 22, bar);
    ctx.fillRect(W - 180 - 60 * Math.sin(t * 0.6), H - 46, 180, 12);
    for (const [x, y] of [[0.25, 0.08], [0.75, 0.93], [0.5, 0.965]]) {
      ctx.fillRect(x * W - 16, y * H - 2, 32, 4);
      ctx.fillRect(x * W - 2, y * H - 16, 4, 32);
    }
  },

  /** Early-2000s optimism: chrome sparkles, a wire globe and orbit rings. */
  y2k(ctx, { W, H, t, k }, l) {
    const c = l.color ?? "#8f7bff";
    const gx = W * (0.5 + 0.34 * Math.sin(k * 1.9 + 0.9));
    const gy = H * (H > W ? 0.88 : 0.9);
    const R = Math.min(W, H) * 0.4;
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.42;
    disc(ctx, gx, gy, R);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const w = Math.abs(Math.cos((i / 6) * Math.PI + t * 0.35));
      ctx.beginPath();
      ctx.ellipse(gx, gy, R * w, R, 0, 0, TAU);
      ctx.stroke();
      const y = ((i + 0.5) / 6) * 2 - 1;
      const rr = Math.sqrt(1 - y * y) * R;
      ctx.beginPath();
      ctx.ellipse(gx, gy + y * R, rr, rr * 0.14, 0, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(-0.4 + i * 0.5 + Math.sin(t * 0.3 + i) * 0.12);
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * (1.3 + i * 0.2), R * 0.32, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    const spots = [[0.12, 0.1, 120], [0.88, 0.2, 84], [0.93, 0.62, 130], [0.07, 0.52, 70], [0.2, 0.8, 100], [0.68, 0.06, 56]];
    spots.forEach(([x, y, s], i) => {
      const tw = 0.72 + 0.28 * Math.sin(t * 1.7 + i * 2.2);
      const px = x * W;
      const py = y * H + Math.sin(t * 0.7 + i) * 14;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(px, py);
      ctx.rotate(Math.sin(t * 0.5 + i) * 0.14);
      ctx.scale(tw, tw);
      const g = ctx.createLinearGradient(-s, -s, s, s);
      [[0, "#ffffff"], [0.35, "#b9c4f7"], [0.5, "#6f7ac9"], [0.6, "#ffffff"], [1, "#ffb8ea"]].forEach(([a, col]) => g.addColorStop(a as number, col as string));
      ctx.beginPath();
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * TAU - Math.PI / 2;
        const b = a + TAU / 8;
        const n = a + TAU / 4;
        if (!j) ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s);
        ctx.quadraticCurveTo(Math.cos(b) * s * 0.12, Math.sin(b) * s * 0.12, Math.cos(n) * s, Math.sin(n) * s);
      }
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "rgba(60,58,150,0.5)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    });
  },

  /** A soft sun with long bands of haze. */
  "grain-sun"(ctx, { W, H, t, k }, l) {
    const tall = H > W;
    const R = Math.min(W, H) * (tall ? 0.46 : 0.4);
    const x = W * (0.5 + 0.12 * Math.sin(k * 1.4));
    const y = H * (tall ? 0.36 : 0.5) - Math.sin(k * 0.8) * H * 0.04 + Math.sin(t * 0.35) * 10;
    glow(ctx, x, y, R * 2.3, alpha(l.color ?? "#ff8a4c", 0.75), W, H, 0.35);
    const g = ctx.createLinearGradient(0, y - R, 0, y + R);
    g.addColorStop(0, l.color2 ?? "#ffe08a");
    g.addColorStop(0.55, l.color ?? "#ff8a4c");
    g.addColorStop(1, l.color3 ?? "#e0407b");
    ctx.fillStyle = g;
    disc(ctx, x, y, R);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const yy = y + R * (0.1 + i * 0.27) + Math.sin(t * 0.3 + i) * 8;
      const w = W * (0.9 + rnd(351, i) * 0.7);
      const xx = W / 2 + Math.sin(t * 0.13 + i * 1.6) * W * 0.18;
      const h = R * (0.055 + i * 0.022);
      const s = ctx.createLinearGradient(xx - w / 2, 0, xx + w / 2, 0);
      const c = l.color3 ?? "#e0407b";
      s.addColorStop(0, alpha(c, 0));
      s.addColorStop(0.5, alpha(c, 0.55));
      s.addColorStop(1, alpha(c, 0));
      ctx.fillStyle = s;
      roundRect(ctx, xx - w / 2, yy, w, h, h / 2);
      ctx.fill();
    }
  },

  /** A live chart that keeps moving to the left. */
  market(ctx, { W, H, t }, l) {
    const up = l.color ?? "#2ee59d";
    const down = l.color2 ?? "#ff5c7a";
    const tall = H > W;
    const top = H * (tall ? 0.62 : 0.5);
    const mid = H * (tall ? 0.8 : 0.76);
    const amp = H * (tall ? 0.1 : 0.16);
    ctx.strokeStyle = l.color3 ?? "#ffffff";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 14; i++) {
      ctx.globalAlpha = 0.07;
      line(ctx, 0, (H * i) / 14, W, (H * i) / 14);
    }
    const step = tall ? 54 : 58;
    const from = Math.floor((t * 46) / step);
    const shift = mod(t * 46, step);
    const n = Math.ceil(W / step) + 2;
    const py = (i: number) => mid - price(i) * amp;
    for (let i = -1; i < n; i++) {
      const id = i + from;
      const x = i * step - shift;
      const a = price(id);
      const b = price(id + 1);
      const rise = b >= a;
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = rise ? up : down;
      ctx.fillRect(x + step / 2 - 1.5, Math.min(py(id), py(id + 1)) - 16 - rnd(361, id) * 26, 3, Math.abs(py(id) - py(id + 1)) + 32 + rnd(362, id) * 40);
      roundRect(ctx, x + step * 0.24, Math.min(py(id), py(id + 1)), step * 0.52, Math.max(8, Math.abs(py(id) - py(id + 1))), 5);
      ctx.fill();
      ctx.globalAlpha = 0.14;
      const v = 0.2 + rnd(363, id) * 0.8;
      ctx.fillRect(x + step * 0.24, H - H * 0.07 * v, step * 0.52, H * 0.07 * v);
    }
    const trend = (x: number) => top - (x / W) * H * 0.09 - price((x + t * 46) / step / 3) * amp * 0.55;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, trend(x));
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = up;
    ctx.lineWidth = 5;
    ctx.shadowColor = up;
    ctx.shadowBlur = 24;
    ctx.stroke();
    ctx.shadowColor = "transparent";
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    const g = ctx.createLinearGradient(0, top - amp, 0, H);
    g.addColorStop(0, alpha(up, 0.3));
    g.addColorStop(1, alpha(up, 0));
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = up;
    disc(ctx, W * 0.93, trend(W * 0.93), 9 + 3 * Math.sin(t * 5));
    ctx.fill();
  },

  /** The painted tin of a Dhaka rickshaw: scalloped borders, big petals, swinging tassels. */
  rickshaw(ctx, { W, H, t }, l) {
    const pink = l.color ?? "#ff2f7d";
    const gold = l.color2 ?? "#ffd400";
    const teal = l.color3 ?? "#00b8a9";
    const ink = "#2a0a3c";
    const rim = [pink, gold, teal, "#ff7a1a", "#ffffff"];
    const tone = `${pink}${gold}${teal}`;
    // The painted frame never moves, so it is painted once.
    cached(ctx, `rickshaw-frame:${tone}`, W, H, (ctx) => {
      ctx.lineWidth = 16;
      ctx.strokeStyle = gold;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.lineWidth = 5;
      ctx.strokeStyle = pink;
      ctx.strokeRect(44, 44, W - 88, H - 88);
      const scallop = (x: number, y: number, a: number, i: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        for (const [r, c] of [[34, ink], [30, rim[i % 5]], [19, rim[(i + 2) % 5]], [8, ink]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI);
          ctx.fill();
        }
        ctx.restore();
      };
      const nx = Math.round(W / 68);
      const ny = Math.round(H / 68);
      for (let i = 0; i < nx; i++) {
        scallop((W * (i + 0.5)) / nx, 0, 0, i);
        scallop((W * (i + 0.5)) / nx, H, Math.PI, i + 1);
      }
      for (let i = 0; i < ny; i++) {
        scallop(0, (H * (i + 0.5)) / ny, -Math.PI / 2, i);
        scallop(W, (H * (i + 0.5)) / ny, Math.PI / 2, i + 2);
      }
    });
    const paintFlower = (ctx: Ctx, R: number, a: string, b: string) => {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * TAU + 0.3);
        ctx.translate(0, -R * 0.55);
        ctx.fillStyle = i % 2 ? teal : "#0a8f4d";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4;
        petal(ctx, R * 0.95, R * 0.2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 2.5;
        line(ctx, 0, -R * 0.12, 0, -R * 0.72);
        ctx.restore();
      }
      for (const [n, len, wid, c, off] of [[10, 1, 0.3, a, 0], [10, 0.74, 0.24, b, 0.31], [8, 0.5, 0.19, a, 0.1], [6, 0.3, 0.13, "#ffffff", 0]] as const)
        for (let i = 0; i < n; i++) {
          ctx.save();
          ctx.rotate((i / n) * TAU + off);
          ctx.fillStyle = c;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 3.4;
          petal(ctx, R * len, R * wid);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      ctx.fillStyle = gold;
      disc(ctx, 0, 0, R * 0.13);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    // Each flower is painted once too, then only turned.
    const flower = (x: number, y: number, R: number, spin: number, a: string, b: string) => {
      const side = R * 3.3;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(spin);
      ctx.translate(-side / 2, -side / 2);
      cached(ctx, `flower:${tone}${a}${b}${Math.round(R)}`, side, side, (c) => {
        c.translate(side / 2, side / 2);
        paintFlower(c, R, a, b);
      });
      ctx.restore();
    };
    const s = Math.min(W, H) / 1080;
    const turn = Math.sin(t * 0.35) * 0.22;
    flower(96, 118, 132 * s, turn, pink, gold);
    flower(W - 96, 118, 132 * s, -turn, "#ff7a1a", "#ffffff");
    flower(96, H - 118, 156 * s, -turn, gold, pink);
    flower(W - 96, H - 118, 156 * s, turn, pink, "#ffb3d1");
    // Tassels swing from the top edge
    const n = H > W ? 7 : 11;
    for (let i = 1; i < n; i++) {
      const x = 230 + ((W - 460) * (i - 1)) / (n - 2);
      ctx.save();
      ctx.translate(x, 52);
      ctx.rotate(Math.sin(t * 1.5 + i * 0.7) * 0.16);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      line(ctx, 0, 0, 0, 34);
      ctx.fillStyle = rim[i % 4];
      disc(ctx, 0, 40, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, 48);
      ctx.lineTo(9, 48);
      ctx.lineTo(15, 84);
      ctx.lineTo(-15, 84);
      ctx.fill();
      ctx.restore();
    }
  },

  "light-leak"(ctx, { W, H, t, k }, l) {
    ctx.globalCompositeOperation = "screen";
    const f = 0.72 + 0.28 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1);
    const c = [l.color ?? "#ff7a2e", l.color2 ?? "#ff2e6a", l.color3 ?? "#ffd08a"];
    [[1.04, 0.16, 0.62], [-0.06, 0.74, 0.56], [0.8, 1.05, 0.42]].forEach(([x, y, r], i) => {
      const a = (l.opacity ?? 0.5) * f * (0.7 + 0.3 * Math.sin(t * 0.6 + i * 2 + k * 2));
      glow(ctx, (x + Math.sin(t * 0.21 + i + k) * 0.1) * W, y * H, r * Math.max(W, H) * 0.72, alpha(c[i], a), W, H, 0.3);
    });
  },

  /** A lit 3D set. Without WebGL the theme's own gradient stays, which is a complete backdrop too. */
  world(ctx, { W, H, t, k, power = 1, look }, l) {
    if (l.world) solid()?.world(ctx, l.world, l.colors ?? [], { W, H, t, k, power, look });
  },

  /** Moving film grain, twelve patterns a second. */
  "film-grain"(ctx, { W, H, t }, l) {
    const f = Math.floor(t * 12);
    const pad = 90;
    ctx.globalAlpha = l.opacity ?? 0.12;
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.translate(-rnd(371, f) * pad, -rnd(372, f) * pad);
    cached(ctx, "film-grain", W + pad, H + pad, (c) => {
      const n = Math.round(((W + pad) * (H + pad)) / 130);
      for (let q = 0; q < 2; q++) {
        c.fillStyle = q ? "#ffffff" : "#000000";
        c.beginPath();
        for (let i = q; i < n; i += 2) c.rect(rnd(373, i) * (W + pad), rnd(374, i) * (H + pad), 2.2, 2.2);
        c.fill();
      }
    });
  },

  /** Cinema bars that glide in as the video opens. */
  letterbox(ctx, { W, H, t }, l) {
    const h = H * (l.size ?? 0.06) * ease.outCubic(clamp(t / 0.9 + 0.35));
    ctx.fillStyle = l.color ?? "#000000";
    ctx.fillRect(0, 0, W, h);
    ctx.fillRect(0, H - h, W, h + 1);
  },
};
