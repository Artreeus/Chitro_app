import type { Layer, LayerKind, ThemeConfig } from "../themes/types";
import { MODERN_LAYERS } from "./backdrops";
import { drawIcon } from "./icons";
import { TAU, alpha, clamp, ease, faded, lerp, mod, rnd, roundRect, span, type Ctx } from "./math";
import { cached, disc, line, petal, star, type BgInfo, type Painter } from "./paint";

export type { BgInfo };

const P: Record<LayerKind, Painter> = {
  ...MODERN_LAYERS,

  blobs(ctx, { W, H, t, k }, l) {
    const sp = l.speed ?? 1;
    (l.points ?? []).forEach((p, i) => {
      // Every new scene also nudges the light to a new place.
      const x = (p.x + Math.sin(t * 0.22 * sp + i * 2.1) * 0.05 + Math.sin(k * 1.1 + i * 2.4) * 0.11 - Math.sin(i * 2.4) * 0.11) * W;
      const y = (p.y + Math.cos(t * 0.18 * sp + i * 1.3) * 0.04 + Math.sin(k * 0.9 + i * 1.7) * 0.07 - Math.sin(i * 1.7) * 0.07) * H;
      const r = p.r * Math.max(W, H) * 0.72 * (1 + Math.sin(t * 0.3 * sp + i) * 0.05);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, p.color);
      g.addColorStop(0.45, alpha(p.color, 0.46));
      g.addColorStop(1, alpha(p.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });
  },

  grid(ctx, { W, H }, l) {
    const s = l.size ?? 54;
    ctx.strokeStyle = l.color ?? "#fff";
    for (let i = 0, x = 0; x <= W; x += s, i++) {
      ctx.globalAlpha = (l.opacity ?? 0.2) * (i % 4 === 0 ? 1 : 0.42);
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.1;
      line(ctx, x, 0, x, H);
    }
    for (let i = 0, y = 0; y <= H; y += s, i++) {
      ctx.globalAlpha = (l.opacity ?? 0.2) * (i % 4 === 0 ? 1 : 0.42);
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.1;
      line(ctx, 0, y, W, y);
    }
  },

  dots(ctx, { W, H }, l) {
    const s = l.size ?? 48;
    ctx.fillStyle = l.color ?? "#fff";
    ctx.globalAlpha = l.opacity ?? 0.1;
    ctx.beginPath();
    for (let y = s / 2; y < H; y += s)
      for (let x = s / 2; x < W; x += s) {
        ctx.moveTo(x + 2.6, y);
        ctx.arc(x, y, 2.6, 0, TAU);
      }
    ctx.fill();
  },

  grain(ctx, { W, H }, l) {
    const n = Math.round((W * H) / 340);
    ctx.globalAlpha = l.opacity ?? 0.08;
    for (let k = 0; k < 2; k++) {
      ctx.fillStyle = k ? "#ffffff" : "#000000";
      ctx.beginPath();
      for (let i = k; i < n; i += 2) ctx.rect(rnd(11, i) * W, rnd(12, i) * H, 2.4, 2.4);
      ctx.fill();
    }
  },

  vignette(ctx, { W, H }, l) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${l.opacity ?? 0.5})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },

  "bars-diagonal"(ctx, { W, H, t }, l) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.42);
    const L = Math.hypot(W, H);
    for (let i = 0; i < 7; i++) {
      const y = -L / 2 + (i + 0.5) * (L / 7);
      const len = L * (0.35 + rnd(5, i) * 0.45);
      const x = -L / 2 + mod(rnd(6, i) * L + t * (22 + rnd(7, i) * 26), L * 1.5) - L * 0.25;
      const g = ctx.createLinearGradient(x, 0, x + len, 0);
      g.addColorStop(0, alpha(l.color ?? "#fff", 0));
      g.addColorStop(1, alpha(l.color ?? "#fff", l.opacity ?? 0.08));
      ctx.fillStyle = g;
      roundRect(ctx, x, y, len, L / 13, L / 26);
      ctx.fill();
    }
    ctx.restore();
  },

  "gold-frame"(ctx, { W, H }, l) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    [l.color, l.color2, l.color, l.color2, l.color].forEach((c, i) => g.addColorStop(i / 4, c ?? "#d9b160"));
    ctx.strokeStyle = g;
    ctx.fillStyle = g;
    ctx.lineWidth = 4;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    for (const [x, y, sx, sy] of [[54, 54, 1, 1], [W - 54, 54, -1, 1], [54, H - 54, 1, -1], [W - 54, H - 54, -1, -1]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(0, 0, 38 + k * 17, 0, Math.PI / 2);
        ctx.stroke();
      }
      ctx.rotate(Math.PI / 4);
      ctx.translate(108, 0);
      ctx.rotate(Math.PI / 2);
      for (const a of [-0.62, 0, 0.62]) {
        ctx.save();
        ctx.rotate(a);
        petal(ctx, 34, 9);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  },

  "light-sweep"(ctx, { W, H, t }, l) {
    const p = mod(t / 7, 1);
    const x = lerp(-W * 0.6, W * 1.6, p);
    ctx.save();
    ctx.translate(x, H / 2);
    ctx.rotate(0.35);
    const g = ctx.createLinearGradient(-220, 0, 220, 0);
    g.addColorStop(0, alpha(l.color ?? "#fff", 0));
    g.addColorStop(0.5, alpha(l.color ?? "#fff", l.opacity ?? 0.1));
    g.addColorStop(1, alpha(l.color ?? "#fff", 0));
    ctx.fillStyle = g;
    ctx.fillRect(-220, -H * 1.2, 440, H * 2.4);
    ctx.restore();
  },

  "blueprint-frame"(ctx, { W, H }, l) {
    const c = l.color ?? "#fff";
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.font = `500 17px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cols = Math.round(W / 240);
    const rows = Math.round(H / 240);
    for (let i = 0; i < cols; i++) {
      const x = 56 + ((W - 112) * (i + 0.5)) / cols;
      ctx.fillText(String(i + 1), x, 25);
      ctx.fillText(String(i + 1), x, H - 24);
      if (i) line(ctx, 56 + ((W - 112) * i) / cols, 42, 56 + ((W - 112) * i) / cols, 66);
    }
    for (let i = 0; i < rows; i++) {
      const y = 56 + ((H - 112) * (i + 0.5)) / rows;
      ctx.fillText(String.fromCharCode(65 + i), 24, y);
      ctx.fillText(String.fromCharCode(65 + i), W - 24, y);
      if (i) line(ctx, 42, 56 + ((H - 112) * i) / rows, 66, 56 + ((H - 112) * i) / rows);
    }
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([16, 9, 3, 9]);
    line(ctx, W / 2, 66, W / 2, H - 66);
    line(ctx, 66, H / 2, W - 66, H / 2);
    ctx.setLineDash([]);
    for (const [x, y, r] of [[W - 150, 172, 58], [152, H - 172, 46]]) {
      disc(ctx, x, y, r);
      ctx.stroke();
      disc(ctx, x, y, r * 0.55);
      ctx.stroke();
      line(ctx, x - r * 1.35, y, x + r * 1.35, y);
      line(ctx, x, y - r * 1.35, x, y + r * 1.35);
    }
  },

  "question-marks"(ctx, { W, H, t }, l) {
    ctx.fillStyle = l.color ?? "#000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const spots = [[0.14, 0.13, 1.1], [0.9, 0.3, 1.5], [0.08, 0.6, 1.35], [0.86, 0.82, 1.05], [0.42, 0.95, 0.9], [0.56, 0.04, 0.75]];
    spots.slice(0, l.count ?? 6).forEach(([x, y, s], i) => {
      ctx.save();
      ctx.globalAlpha = l.opacity ?? 0.08;
      ctx.translate(x * W + Math.sin(t * 0.4 + i * 1.7) * 16, y * H + Math.cos(t * 0.33 + i) * 20);
      ctx.rotate((rnd(21, i) - 0.5) * 0.7 + Math.sin(t * 0.28 + i * 2) * 0.05);
      ctx.font = `800 ${Math.round(430 * s)}px "Inter", sans-serif`;
      ctx.fillText("?", 0, 0);
      ctx.restore();
    });
  },

  constellation(ctx, { W, H, t }, l) {
    const n = l.count ?? 34;
    const pts = Array.from({ length: n }, (_, i) => ({
      x: mod(rnd(31, i) + Math.sin(t * 0.09 + i * 1.9) * 0.035, 1) * W,
      y: mod(rnd(32, i) + Math.cos(t * 0.08 + i * 2.3) * 0.03, 1) * H,
      r: 2 + rnd(33, i) * 4,
    }));
    const reach = Math.sqrt((W * H) / n) * 1.32;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = l.color ?? "#fff";
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d > reach) continue;
        ctx.globalAlpha = 0.34 * (1 - d / reach);
        line(ctx, pts[i].x, pts[i].y, pts[j].x, pts[j].y);
        // A light travels along some of the links.
        if ((i * 7 + j) % 9 === 0) {
          const p = mod(t * 0.32 + rnd(34, i * 40 + j), 1);
          ctx.globalAlpha = 0.9 * Math.sin(p * Math.PI);
          ctx.fillStyle = l.color2 ?? "#fff";
          disc(ctx, lerp(pts[i].x, pts[j].x, p), lerp(pts[i].y, pts[j].y, p), 3.6);
          ctx.fill();
        }
      }
    pts.forEach((p, i) => {
      const tw = 0.6 + 0.4 * Math.sin(t * 1.4 + i * 2.2);
      ctx.globalAlpha = 0.16 * tw;
      ctx.fillStyle = l.color ?? "#fff";
      disc(ctx, p.x, p.y, p.r * 4.2);
      ctx.fill();
      ctx.globalAlpha = 0.9 * tw;
      disc(ctx, p.x, p.y, p.r);
      ctx.fill();
      if (i % 11 === 4) {
        const pulse = mod(t * 0.5 + rnd(35, i), 1);
        ctx.strokeStyle = l.color2 ?? "#fff";
        ctx.globalAlpha = 0.7 * (1 - pulse);
        ctx.lineWidth = 2.4;
        disc(ctx, p.x, p.y, 8 + pulse * 46);
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawIcon(ctx, "map-pin", p.x, p.y - 23, 46, { color: l.color2 ?? "#fff", stroke: 2.2 });
        ctx.strokeStyle = l.color ?? "#fff";
        ctx.lineWidth = 1.6;
      }
    });
  },

  bubbles(ctx, { W, H, t }, l) {
    const colors = [l.color, l.color2, l.color3];
    for (let i = 0; i < (l.count ?? 14); i++) {
      const r = 40 + rnd(41, i) * 130;
      const y = mod(rnd(42, i) * (H + 2 * r) - t * (14 + rnd(43, i) * 26), H + 2 * r) - r;
      const x = rnd(44, i) * W + Math.sin(t * 0.5 + i) * 30;
      const c = colors[i % 3] ?? "#fff";
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.35, alpha(c, 0.42));
      g.addColorStop(1, alpha(c, 0.2));
      ctx.fillStyle = g;
      disc(ctx, x, y, r);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },

  "feed-lines"(ctx, { W, H }, l) {
    ctx.fillStyle = l.color ?? "#ccc";
    const cols = W > H ? 3 : 2;
    const cw = W / cols;
    for (let c = 0; c < cols; c++)
      for (let k = 0, y = -120 + rnd(51, c) * 200; y < H; k++) {
        const h = 250 + rnd(52, c * 20 + k) * 200;
        ctx.globalAlpha = (l.opacity ?? 0.5) * 0.36;
        roundRect(ctx, c * cw + 28, y, cw - 56, h, 26);
        ctx.fill();
        ctx.globalAlpha = (l.opacity ?? 0.5) * 0.75;
        disc(ctx, c * cw + 82, y + 56, 24);
        ctx.fill();
        roundRect(ctx, c * cw + 122, y + 36, cw * 0.3, 13, 6);
        ctx.fill();
        roundRect(ctx, c * cw + 122, y + 60, cw * 0.18, 11, 5);
        ctx.fill();
        for (let r = 0; r < 3; r++) {
          roundRect(ctx, c * cw + 56, y + 110 + r * 32, (cw - 112) * (0.95 - r * 0.2), 13, 6);
          ctx.fill();
        }
        y += h + 34;
      }
  },

  starburst(ctx, { W, H, t }, l) {
    const n = l.count ?? 18;
    const R = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H * 0.44);
    ctx.rotate(t * 0.045);
    ctx.fillStyle = l.color ?? "#fff";
    ctx.globalAlpha = l.opacity ?? 0.5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      ctx.lineTo(Math.cos(a + Math.PI / n) * R, Math.sin(a + Math.PI / n) * R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  halftone(ctx, { W, H }, l) {
    const s = l.size ?? 34;
    ctx.fillStyle = l.color ?? "#000";
    ctx.globalAlpha = l.opacity ?? 0.5;
    ctx.beginPath();
    const far = Math.hypot(W, H) / 2;
    for (let r = 0, y = 0; y < H + s; y += s * 0.5, r++)
      for (let x = r % 2 ? s / 2 : 0; x < W + s; x += s) {
        const d = Math.hypot(x - W / 2, y - H * 0.44) / far;
        const rad = clamp((d - 0.42) * 1.35) * s * 0.5;
        if (rad < 0.7) continue;
        ctx.moveTo(x + rad, y);
        ctx.arc(x, y, rad, 0, TAU);
      }
    ctx.fill();
  },

  "code-rain"(ctx, { W, H, t }, l) {
    const s = l.size ?? 34;
    const chars = "01<>/{}[]=+*#$%&;:ABCDEF89অআইউকখগচজটডতদনপবমযরলশসহ".split("");
    ctx.font = `500 ${s * 0.72}px "JetBrains Mono", "Hind Siliguri", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cols = Math.ceil(W / s);
    const rows = Math.ceil(H / s);
    for (let c = 0; c < cols; c++) {
      if (rnd(61, c) < 0.26) continue;
      const speed = 4 + rnd(62, c) * 9;
      const len = 8 + Math.floor(rnd(63, c) * 14);
      const head = mod(rnd(64, c) * (rows + len) + t * speed, rows + len);
      const h0 = Math.floor(head);
      for (let k = 0; k < len; k++) {
        const r = h0 - k;
        if (r < 0 || r >= rows) continue;
        const flip = Math.floor(t * 3 + rnd(65, c * 97 + r) * 9);
        ctx.fillStyle = k === 0 ? "#dcffe9" : (l.color ?? "#0f0");
        ctx.globalAlpha = (l.opacity ?? 0.4) * (k === 0 ? 1.4 : 1 - k / len);
        ctx.fillText(chars[Math.floor(rnd(66, c * 131 + r * 7 + flip) * chars.length)], (c + 0.5) * s, (r + 0.5) * s);
      }
    }
  },

  scanlines(ctx, { W, H }, l) {
    ctx.fillStyle = l.color ?? "#000";
    ctx.globalAlpha = l.opacity ?? 0.2;
    ctx.beginPath();
    for (let y = 0; y < H; y += 6) ctx.rect(0, y, W, 2.4);
    ctx.fill();
  },

  "chalk-smudge"(ctx, { W, H }, l) {
    for (let i = 0; i < 9; i++) {
      ctx.save();
      ctx.translate(rnd(71, i) * W, rnd(72, i) * H);
      ctx.rotate(-0.5 + rnd(73, i) * 0.8);
      ctx.scale(1, 0.26);
      const r = 260 + rnd(74, i) * 420;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, alpha(l.color ?? "#fff", l.opacity ?? 0.06));
      g.addColorStop(1, alpha(l.color ?? "#fff", 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.045;
    ctx.beginPath();
    for (let i = 0; i < 2600; i++) ctx.rect(rnd(75, i) * W, rnd(76, i) * H, 2 + rnd(77, i) * 16, 1.4);
    ctx.fill();
    // Wooden rim
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#8a5d3a";
    ctx.lineWidth = 34;
    ctx.strokeRect(9, 9, W - 18, H - 18);
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 28, W - 56, H - 56);
  },

  doodles(ctx, { W, H, t }, l) {
    const names = ["lightbulb", "star", "atom", "pencil", "book-open", "globe", "music", "ruler", "calculator", "rocket", "flask-conical", "brain"];
    const n = l.count ?? 10;
    const boil = Math.floor(t * 4);
    for (let i = 0; i < n; i++) {
      // Keep the doodles to the edges so they never sit behind the text.
      const left = i % 2 === 0;
      const y = ((Math.floor(i / 2) + 0.5) / Math.ceil(n / 2)) * (H - 180) + 90;
      const x = left ? 92 + rnd(81, i) * 50 : W - 92 - rnd(81, i) * 50;
      ctx.save();
      ctx.globalAlpha = l.opacity ?? 0.3;
      ctx.translate(x + (rnd(82, i * 50 + boil) - 0.5) * 2.4, y + (rnd(83, i * 50 + boil) - 0.5) * 2.4);
      ctx.rotate((rnd(84, i) - 0.5) * 0.7);
      drawIcon(ctx, names[i % names.length], 0, 0, 82 + rnd(85, i) * 30, { color: l.color ?? "#fff", stroke: 1.5, draw: span(t, i * 0.12, 1.2) * 0.999 + 0.001 });
      ctx.restore();
    }
  },

  alpona(ctx, { W, H, t }, l) {
    const [a, b, c] = [l.color ?? "#d32f2f", l.color2 ?? "#f29a1f", l.color3 ?? "#1f8a5b"];
    const mandala = (R: number, spin: number) => {
      const ring = (n: number, r: number, len: number, wid: number, color: string, rot: number) => {
        ctx.fillStyle = color;
        for (let i = 0; i < n; i++) {
          ctx.save();
          ctx.rotate((i / n) * TAU + rot);
          ctx.translate(0, -r);
          petal(ctx, len, wid);
          ctx.fill();
          ctx.restore();
        }
      };
      const beads = (n: number, r: number, size: number, color: string, rot: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const g = (i / n) * TAU + rot;
          ctx.moveTo(Math.cos(g) * r + size, Math.sin(g) * r);
          ctx.arc(Math.cos(g) * r, Math.sin(g) * r, size, 0, TAU);
        }
        ctx.fill();
      };
      ring(16, R * 0.7, R * 0.3, R * 0.075, a, spin);
      ring(16, R * 0.7, R * 0.2, R * 0.036, "#fff6e0", spin);
      beads(32, R * 0.68, R * 0.014, c, -spin);
      ctx.strokeStyle = b;
      ctx.lineWidth = R * 0.016;
      disc(ctx, 0, 0, R * 0.64);
      ctx.stroke();
      ring(12, R * 0.38, R * 0.25, R * 0.08, b, -spin * 1.4);
      ring(12, R * 0.38, R * 0.16, R * 0.036, a, -spin * 1.4);
      beads(24, R * 0.345, R * 0.013, a, spin);
      ring(8, R * 0.1, R * 0.23, R * 0.066, c, spin * 2);
      ctx.fillStyle = a;
      disc(ctx, 0, 0, R * 0.095);
      ctx.fill();
      ctx.fillStyle = "#fff6e0";
      disc(ctx, 0, 0, R * 0.04);
      ctx.fill();
    };
    const R = Math.min(W * 0.46, H * 0.34);
    const grow = ease.outExpo(span(t, 0, 1.6));
    ctx.save();
    ctx.translate(W / 2, -R * 0.2);
    ctx.scale(0.7 + grow * 0.3, 0.7 + grow * 0.3);
    mandala(R, t * 0.05);
    ctx.restore();
    for (const x of [0, W]) {
      ctx.save();
      ctx.translate(x, H);
      mandala(R * 0.52, t * (x ? -0.06 : 0.06));
      ctx.restore();
    }
  },

  notebook(ctx, { W, H }, l) {
    ctx.strokeStyle = l.color ?? "#a9c1dc";
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.42;
    for (let x = 0; x < W; x += 48) line(ctx, x, 0, x, H);
    for (let y = 0; y < H; y += 48) line(ctx, 0, y, W, y);
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = l.color2 ?? "#ef8f8f";
    ctx.lineWidth = 3;
    line(ctx, 62, 0, 62, H);
    ctx.globalAlpha = 1;
    for (let y = 100; y < H; y += 190) {
      ctx.fillStyle = "rgba(80,66,40,0.22)";
      disc(ctx, 28, y, 14);
      ctx.fill();
      ctx.fillStyle = "#d9cdb2";
      disc(ctx, 28, y + 2, 12);
      ctx.fill();
    }
  },

  stickers(ctx, { W, H, t }, l) {
    const items: [number, number, string, string, number][] = [
      [0.86, 0.075, "star", l.color ?? "#f2542d", 0.18],
      [0.17, 0.12, "smile", l.color2 ?? "#2d6cdf", -0.2],
      [0.9, 0.9, "rocket", l.color3 ?? "#26a269", 0.12],
      [0.15, 0.93, "music-2", l.color ?? "#f2542d", -0.14],
    ];
    items.forEach(([x, y, icon, color, rot], i) => {
      const s = ease.spring(span(t, 0.1 + i * 0.12, 0.8));
      if (s <= 0) return;
      ctx.save();
      ctx.translate(x * W, y * H);
      ctx.rotate(rot + Math.sin(t * 1.1 + i) * 0.045);
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(60,50,30,0.2)";
      disc(ctx, 4, 7, 60);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      disc(ctx, 0, 0, 60);
      ctx.fill();
      ctx.fillStyle = color;
      disc(ctx, 0, 0, 50);
      ctx.fill();
      drawIcon(ctx, icon, 0, 0, 60, { color: "#ffffff", stroke: 2.3 });
      ctx.restore();
    });
  },

  "neon-frame"(ctx, { W, H, t }, l) {
    // Two broken tubes: they stutter on, then hum.
    const flick = (seed: number) => {
      if (t > 1.1) return 0.9 + 0.1 * Math.sin(t * 9 + seed) * Math.sin(t * 2.3 + seed);
      return rnd(seed, Math.floor(t * 22)) < t * 0.95 ? 1 : 0.16;
    };
    const tube = (inset: number, r: number, color: string, dash: number[], off: number, a: number) => {
      ctx.setLineDash(dash);
      ctx.lineDashOffset = off;
      ctx.lineCap = "round";
      roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, r);
      for (const [w, o] of [[34, 0.1], [20, 0.18], [10, 0.5]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.globalAlpha = o * a;
        ctx.stroke();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.6;
      ctx.globalAlpha = 0.95 * a;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const peri = 2 * (W + H);
    tube(42, 58, l.color ?? "#f0f", [peri * 0.36, peri * 0.14], peri * 0.05, flick(3));
    tube(74, 40, l.color2 ?? "#0ff", [peri * 0.2, peri * 0.28], peri * 0.31, flick(8));
  },

  newsprint(ctx, { W, H }, l) {
    ctx.fillStyle = l.color ?? "#6b6152";
    ctx.globalAlpha = l.opacity ?? 0.16;
    ctx.beginPath();
    for (let i = 0; i < (W * H) / 900; i++) ctx.rect(rnd(91, i) * W, rnd(92, i) * H, 1.6 + rnd(93, i) * 1.8, 1.6);
    ctx.fill();
    ctx.globalAlpha = 0.045;
    for (const at of [0.5]) {
      const y = H * at;
      const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "#000");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 30, W, 60);
    }
  },

  masthead(ctx, { W, H, lang, handle }, l) {
    const c = l.color ?? "#000";
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.lineWidth = 1.3;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    const name = handle.replace(/^@/, "") || (lang === "bn" ? "দৈনিক গল্প" : "The Daily Story");
    const bn = /[\u0980-\u09FF]/.test(name);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    let size = 78;
    const font = () => (ctx.font = bn ? `900 ${size}px "Noto Serif Bengali", serif` : `900 ${size}px "Playfair Display", serif`);
    font();
    while (ctx.measureText(name).width > W - 200 && size > 28) {
      size -= 2;
      font();
    }
    ctx.fillText(name, W / 2, 128);
    ctx.lineWidth = 5;
    line(ctx, 60, 156, W - 60, 156);
    ctx.lineWidth = 1.3;
    line(ctx, 60, 165, W - 60, 165);
    line(ctx, 60, 202, W - 60, 202);
    ctx.font = lang === "bn" ? `500 21px "Hind Siliguri", serif` : `500 20px "Playfair Display", serif`;
    ctx.textAlign = "left";
    ctx.fillText(lang === "bn" ? "বিশেষ সংখ্যা" : "Special edition", 66, 191);
    ctx.textAlign = "right";
    ctx.fillText(lang === "bn" ? "প্রথম পাতা" : "Front page", W - 66, 191);
  },

  lattice(ctx, { W, H }, l) {
    const s = l.size ?? 120;
    ctx.strokeStyle = l.color ?? "#fff";
    ctx.globalAlpha = l.opacity ?? 0.16;
    ctx.lineWidth = 2;
    for (let y = 0; y <= H + s; y += s)
      for (let x = 0; x <= W + s; x += s) {
        // Eight-point star made from two squares, joined by short links.
        const q = s * 0.29;
        ctx.strokeRect(x - q, y - q, q * 2, q * 2);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-q, -q, q * 2, q * 2);
        ctx.restore();
        const e = q * Math.SQRT2;
        line(ctx, x + e, y, x + s - e, y);
        line(ctx, x, y + e, x, y + s - e);
      }
  },

  arch(ctx, { W, H }, l) {
    const path = (inset: number) => {
      const L = inset;
      const R = W - inset;
      const top = inset * 0.9;
      const spring = Math.min(H * 0.36, top + (R - L) * 0.42);
      ctx.beginPath();
      ctx.moveTo(L, H + 20);
      ctx.lineTo(L, spring);
      ctx.bezierCurveTo(L, lerp(spring, top, 0.62), lerp(L, W / 2, 0.52), lerp(spring, top, 0.7), W / 2, top);
      ctx.bezierCurveTo(lerp(R, W / 2, 0.52), lerp(spring, top, 0.7), R, lerp(spring, top, 0.62), R, spring);
      ctx.lineTo(R, H + 20);
      ctx.closePath();
    };
    path(74);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, l.color2 ?? "#10443f");
    g.addColorStop(1, alpha(l.color2 ?? "#10443f", 0.9));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = l.color ?? "#e3c078";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.lineWidth = 1.8;
    path(90);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    path(102);
    ctx.setLineDash([3, 13]);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.setLineDash([]);
  },

  crescent(ctx, { W, H, t }, l) {
    const c = l.color ?? "#fff";
    const x = W / 2;
    const y = Math.min(H * 0.15, 240);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 250);
    g.addColorStop(0, alpha(c, 0.32 + 0.05 * Math.sin(t)));
    g.addColorStop(1, alpha(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 250, y - 250, 500, 500);
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.8) * 5);
    ctx.rotate(-0.42);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, 44, Math.PI * 0.28, Math.PI * 1.72, false);
    ctx.arc(20, 0, 35, Math.PI * 1.62, Math.PI * 0.38, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = c;
    star(ctx, x + 42, y - 6 + Math.sin(t * 0.8) * 5, 5, 14, 6, t * 0.1);
    ctx.fill();
    // Hanging lanterns
    for (const [px, len, k] of [[0.2, 0.2, 1], [0.8, 0.2, 2]] as const) {
      ctx.save();
      ctx.translate(px * W, 0);
      ctx.rotate(Math.sin(t * 0.9 + k) * 0.025);
      const ly = len * Math.min(H, 1500) + 40;
      ctx.strokeStyle = alpha(c, 0.7);
      ctx.lineWidth = 2;
      line(ctx, 0, 0, 0, ly - 34);
      const lg = ctx.createRadialGradient(0, ly, 0, 0, ly, 92);
      lg.addColorStop(0, alpha("#ffcf73", 0.55 + 0.1 * Math.sin(t * 2.2 + k)));
      lg.addColorStop(1, alpha("#ffcf73", 0));
      ctx.fillStyle = lg;
      ctx.fillRect(-92, ly - 92, 184, 184);
      ctx.fillStyle = alpha("#ffe2a0", 0.92);
      ctx.beginPath();
      ctx.moveTo(0, ly - 36);
      ctx.lineTo(18, ly - 14);
      ctx.lineTo(14, ly + 22);
      ctx.lineTo(-14, ly + 22);
      ctx.lineTo(-18, ly - 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#a9823a";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      line(ctx, -7, ly - 14, -5, ly + 22);
      line(ctx, 7, ly - 14, 5, ly + 22);
      ctx.restore();
    }
  },

  "sun-glow"(ctx, { W, H, t }, l) {
    const x = W * 0.82;
    const y = H * 0.1;
    const R = Math.max(W, H) * 0.75;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, alpha(l.color ?? "#fff", l.opacity ?? 0.9));
    g.addColorStop(0.32, alpha(l.color ?? "#fff", 0.36));
    g.addColorStop(1, alpha(l.color ?? "#fff", 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.02);
    const ray = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    ray.addColorStop(0, alpha(l.color ?? "#fff", 1));
    ray.addColorStop(1, alpha(l.color ?? "#fff", 0));
    ctx.fillStyle = ray;
    for (let i = 0; i < 12; i++) {
      ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 0.7 + i * 1.7);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos((i / 12) * TAU) * R, Math.sin((i / 12) * TAU) * R);
      ctx.lineTo(Math.cos((i / 12) * TAU + 0.16) * R, Math.sin((i / 12) * TAU + 0.16) * R);
      ctx.fill();
    }
    ctx.restore();
  },

  storybook(ctx, { W, H, t }, l) {
    // Rocket on a dotted arc
    const p = mod(t / 11, 1);
    const at = (q: number): [number, number] => [lerp(-80, W + 80, q), H * 0.15 - Math.sin(q * Math.PI) * H * 0.075 + 20];
    ctx.fillStyle = l.color ?? "#e2622f";
    for (let i = 1; i < 26; i++) {
      const q = p - i * 0.012;
      if (q < 0) break;
      const [dx, dy] = at(q);
      ctx.globalAlpha = 0.5 * (1 - i / 26);
      disc(ctx, dx, dy, 4.4);
      ctx.fill();
    }
    const [rx, ry] = at(p);
    const [nx, ny] = at(p + 0.01);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.translate(rx, ry);
    ctx.rotate(Math.atan2(ny - ry, nx - rx) + Math.PI / 4);
    drawIcon(ctx, "rocket", 0, 0, 74, { color: l.color ?? "#e2622f", stroke: 2 });
    ctx.restore();
    // Hills and an open book along the bottom edge
    ctx.globalAlpha = 1;
    const base = H - Math.min(150, H * 0.09);
    ctx.fillStyle = alpha(l.color2 ?? "#2f8f8a", 0.3);
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, base);
    ctx.quadraticCurveTo(W * 0.25, base - 110, W * 0.55, base + 10);
    ctx.quadraticCurveTo(W * 0.8, base + 90, W, base - 50);
    ctx.lineTo(W, H);
    ctx.fill();
    ctx.save();
    ctx.translate(W / 2, H + 12);
    const bw = Math.min(W * 0.42, 460);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.fillStyle = l.color ?? "#e2622f";
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.bezierCurveTo(bw * 0.3, -110, bw * 0.75, -108, bw + 16, -66);
      ctx.lineTo(bw + 16, 20);
      ctx.lineTo(0, 20);
      ctx.fill();
      ctx.fillStyle = l.color3 ?? "#fff";
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.bezierCurveTo(bw * 0.3, -138, bw * 0.75, -128, bw, -92);
      ctx.lineTo(bw, 0);
      ctx.lineTo(0, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(91,47,28,0.2)";
      ctx.lineWidth = 4;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(bw * 0.12, -66 + r * 24);
        ctx.quadraticCurveTo(bw * 0.45, -120 + r * 24, bw * 0.88, -84 + r * 24);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  },

  "pixel-sky"(ctx, { W, H, t }, l) {
    const g = 12;
    for (let i = 0; i < (l.count ?? 50); i++) {
      const x = Math.floor((rnd(101, i) * W) / g) * g;
      const y = Math.floor((rnd(102, i) * H * 0.72) / g) * g;
      const on = Math.floor(t * 2 + rnd(103, i) * 6) % 4;
      ctx.globalAlpha = on === 0 ? 0.25 : 0.8;
      ctx.fillStyle = i % 5 ? (l.color ?? "#fff") : (l.color2 ?? "#ff0");
      const s = i % 7 === 0 ? g : g / 2;
      ctx.fillRect(x, y, s, s);
    }
    // Blocky moon
    ctx.globalAlpha = 1;
    const mx = W * 0.8;
    const my = H * 0.11;
    for (let yy = -5; yy <= 5; yy++)
      for (let xx = -5; xx <= 5; xx++) {
        if (xx * xx + yy * yy > 27) continue;
        const crater = (xx === 1 && yy === -2) || (xx === -2 && yy === 1) || (xx === 2 && yy === 2);
        ctx.fillStyle = crater ? "#d8cf9a" : "#fff6cf";
        ctx.fillRect(Math.round(mx / g) * g + xx * g, Math.round(my / g) * g + yy * g, g + 1, g + 1);
      }
  },

  "pixel-city"(ctx, { W, H, t }, l) {
    const g = 12;
    for (const [depth, color, hmin, hmax, speed] of [[1, l.color2 ?? "#1c1560", 0.1, 0.22, 3], [2, l.color ?? "#0d0a33", 0.05, 0.15, 7]] as const) {
      const bw = 10 * g;
      const shift = Math.floor((t * speed * 4) / g) * g;
      const first = Math.floor(shift / bw);
      for (let k = first; k * bw - shift < W + bw; k++) {
        const x = k * bw - shift;
        const h = Math.floor((lerp(hmin, hmax, rnd(110 + depth, k)) * H) / g) * g;
        ctx.fillStyle = color;
        ctx.fillRect(x, H - h, bw, h);
        if (rnd(113, k) > 0.6) ctx.fillRect(x + 4 * g, H - h - 3 * g, g, 3 * g);
        ctx.fillStyle = l.color3 ?? "#ff0";
        for (let wy = H - h + 2 * g; wy < H - g; wy += 3 * g)
          for (let wx = 0; wx < 3; wx++) {
            const id = k * 997 + wy + wx * 13 + depth;
            if (rnd(114, id) < 0.52) continue;
            ctx.globalAlpha = (depth === 1 ? 0.4 : 0.9) * (rnd(115, id + Math.floor(t * 0.7 + rnd(116, id) * 5)) < 0.12 ? 0.3 : 1);
            ctx.fillRect(x + 2 * g + wx * 3 * g - g / 2, wy, g, g);
          }
        ctx.globalAlpha = 1;
      }
    }
  },

  velvet(ctx, { W, H }, l) {
    const n = Math.round(W / 74);
    for (let i = 0; i < n; i++) {
      const x = (i / n) * W;
      const w = W / n;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      const k = 0.55 + rnd(121, i) * 0.45;
      g.addColorStop(0, alpha(l.color2 ?? "#000", (l.opacity ?? 0.5) * k));
      g.addColorStop(0.5, alpha(l.color ?? "#fff", (l.opacity ?? 0.5) * 0.7 * k));
      g.addColorStop(1, alpha(l.color2 ?? "#000", (l.opacity ?? 0.5) * k));
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, w + 1, H);
    }
  },

  "editorial-rule"(ctx, { W, H, t }, l) {
    const p = ease.outExpo(span(t, 0.1, 1.2));
    ctx.fillStyle = l.color2 ?? "#000";
    ctx.fillRect(84, H - 86, (W - 168) * p, 3);
    ctx.fillStyle = l.color ?? "#c4532d";
    ctx.beginPath();
    ctx.arc(W, H * 0.12, Math.min(W, H) * 0.15 * p, 0, TAU);
    ctx.fill();
  },

  "corner-shape"(ctx, { W, H, t }, l) {
    const p = ease.outExpo(span(t, 0, 1.4));
    const R = Math.min(W, H);
    ctx.fillStyle = l.color2 ?? "#d2f5e3";
    disc(ctx, W, 0, R * 0.42 * p);
    ctx.fill();
    ctx.fillStyle = l.color ?? "#0b9f63";
    disc(ctx, W, 0, R * 0.22 * p);
    ctx.fill();
    ctx.strokeStyle = l.color ?? "#0b9f63";
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.5;
    disc(ctx, 0, H, R * (0.27 + 0.012 * Math.sin(t * 0.8)) * p);
    ctx.stroke();
    disc(ctx, 0, H, R * (0.33 + 0.012 * Math.sin(t * 0.8 + 0.7)) * p);
    ctx.stroke();
  },

  "synth-sky"(ctx, { W, H, t }, l) {
    ctx.fillStyle = l.color ?? "#fff";
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * (0.5 + rnd(131, i)) + i));
      const s = 1.6 + rnd(132, i) * 2.6;
      ctx.fillRect(rnd(133, i) * W, rnd(134, i) * H * 0.56, s, s);
    }
  },

  "synth-horizon"(ctx, { W, H, t }, l) {
    const hz = H * 0.665;
    const R = Math.min(W * 0.33, H * 0.26);
    const cx = W / 2;
    const cy = hz - R * 0.5;
    const halo = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.1);
    halo.addColorStop(0, alpha(l.color ?? "#f0f", 0.42));
    halo.addColorStop(1, alpha(l.color ?? "#f0f", 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, hz);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, hz);
    ctx.clip();
    ctx.beginPath();
    // The stripes are gaps, so the sky shows through them.
    let y = cy - R;
    ctx.rect(cx - R, y, R * 2, R * 0.9);
    y += R * 0.9;
    for (let i = 0; i < 9; i++) {
      const gap = 5 + i * 3.6;
      const band = Math.max(4, 26 - i * 2.2);
      ctx.rect(cx - R, y + gap, R * 2, band);
      y += gap + band;
    }
    ctx.clip();
    const sg = ctx.createLinearGradient(0, cy - R, 0, cy + R);
    sg.addColorStop(0, l.color3 ?? "#ffe35c");
    sg.addColorStop(0.55, "#ff7a59");
    sg.addColorStop(1, l.color ?? "#ff3fa4");
    ctx.fillStyle = sg;
    disc(ctx, cx, cy, R);
    ctx.fill();
    ctx.restore();
    // Mountains
    ctx.fillStyle = "#1a0638";
    ctx.strokeStyle = alpha(l.color2 ?? "#0ff", 0.8);
    ctx.lineWidth = 2.4;
    for (const side of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(side ? W : 0, hz);
      for (let i = 0; i <= 6; i++) {
        const q = i / 6;
        const px = side ? W - q * W * 0.36 : q * W * 0.36;
        ctx.lineTo(px, hz - (1 - q) * (60 + rnd(140 + side, i) * 110) * (i % 2 ? 0.55 : 1));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Floor grid, rushing forward
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hz, W, H - hz);
    ctx.clip();
    ctx.strokeStyle = l.color ?? "#f0f";
    for (let i = 0; i < 16; i++) {
      const z = (i + mod(t * 0.9, 1)) / 16;
      const yy = hz + Math.pow(z, 2.5) * (H - hz) * 1.05;
      ctx.globalAlpha = 0.18 + 0.75 * z;
      ctx.lineWidth = 1 + z * 3.4;
      line(ctx, 0, yy, W, yy);
    }
    ctx.lineWidth = 2;
    for (let i = -16; i <= 16; i++) {
      ctx.globalAlpha = 0.6;
      line(ctx, cx + i * W * 0.035, hz, cx + i * W * 0.27, H);
    }
    ctx.restore();
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 3;
    line(ctx, 0, hz, W, hz);
  },

  heritage(ctx, { W, H }, l) {
    const red = l.color ?? "#e3162f";
    const R = Math.min(W, H) * 0.34;
    const cx = W * (W > H ? 0.8 : 0.5);
    const cy = H * (W > H ? 0.46 : 0.36);
    for (let i = 5; i >= 1; i--) {
      ctx.fillStyle = alpha(red, 0.055);
      disc(ctx, cx, cy, R * (1 + i * 0.16));
      ctx.fill();
    }
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = red;
    disc(ctx, cx, cy, R);
    ctx.fill();
    // Seven nested triangles, after the National Martyrs' Memorial at Savar
    ctx.globalAlpha = 1;
    const base = H - 74;
    const tall = Math.min(H * 0.24, 430);
    for (let i = 6; i >= 0; i--) {
      const h = tall * (1 - i * 0.115);
      const w = 70 + i * 66;
      ctx.fillStyle = alpha(l.color2 ?? "#fff", 0.035 + (6 - i) * 0.011);
      ctx.strokeStyle = alpha(l.color2 ?? "#fff", 0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, base - h);
      ctx.quadraticCurveTo(W / 2 + w * 0.22, base - h * 0.3, W / 2 + w, base);
      ctx.lineTo(W / 2 - w, base);
      ctx.quadraticCurveTo(W / 2 - w * 0.22, base - h * 0.3, W / 2, base - h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Nakshi border strips
    for (const y of [36, H - 36]) {
      ctx.fillStyle = red;
      ctx.fillRect(0, y - 36, W, 72);
      ctx.fillStyle = l.color3 ?? "#ffd766";
      ctx.fillRect(0, y - 36 + (y < 100 ? 72 : -5), W, 5);
      const n = Math.round(W / 72);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * W;
        ctx.fillStyle = l.color2 ?? "#fff";
        ctx.beginPath();
        ctx.moveTo(x, y - 23);
        ctx.lineTo(x + 23, y);
        ctx.lineTo(x, y + 23);
        ctx.lineTo(x - 23, y);
        ctx.fill();
        ctx.fillStyle = "#00573f";
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x - 12, y);
        ctx.fill();
        ctx.fillStyle = l.color3 ?? "#ffd766";
        disc(ctx, x + W / n / 2, y, 5);
        ctx.fill();
      }
    }
  },
};

const STATIC = new Set<LayerKind>([
  "grid", "dots", "grain", "vignette", "gold-frame", "blueprint-frame", "feed-lines", "halftone", "scanlines",
  "chalk-smudge", "notebook", "newsprint", "masthead", "lattice", "arch", "velvet", "heritage",
]);

function baseFill(ctx: Ctx, theme: ThemeConfig, W: number, H: number): void {
  const { type, angle, stops } = theme.background;
  let g: CanvasGradient;
  if (type === "radial") g = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.hypot(W, H) * 0.6);
  else {
    const a = ((angle - 90) * Math.PI) / 180;
    const r = (Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a))) / 2;
    g = ctx.createLinearGradient(W / 2 - Math.cos(a) * r, H / 2 - Math.sin(a) * r, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
  }
  stops.forEach((s) => g.addColorStop(s.at, s.color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

const paintLayer = (ctx: Ctx, b: BgInfo, l: Layer) => {
  ctx.save();
  P[l.kind](ctx, b, l);
  ctx.restore();
};

export function drawBackground(ctx: Ctx, theme: ThemeConfig, b: BgInfo): void {
  const layers = theme.background.layers;
  // Runs of still layers are painted once and reused. Moving layers are painted every frame.
  let i = 0;
  let first = true;
  while (first || i < layers.length) {
    let j = i;
    while (j < layers.length && STATIC.has(layers[j].kind)) j++;
    if (first || j > i) {
      const run = layers.slice(i, j);
      const withBase = first;
      const extra = run.some((l) => l.kind === "masthead") ? `${b.lang}:${b.handle}` : "";
      cached(ctx, `${theme.id}:${theme.look ?? 0}:${i}:${j}:${extra}`, b.W, b.H, (c) => {
        if (withBase) baseFill(c, theme, b.W, b.H);
        run.forEach((l) => paintLayer(c, b, l));
      });
      first = false;
    }
    i = j;
    while (i < layers.length && !STATIC.has(layers[i].kind)) paintLayer(ctx, b, layers[i++]);
  }
}

/** Layers that sit on top of the scene: grain, light leaks, cinema bars. */
export function drawForeground(ctx: Ctx, theme: ThemeConfig, b: BgInfo): void {
  for (const l of theme.foreground) paintLayer(ctx, b, l);
}

/* ---------------------------------------------------------------- particles */

export function drawParticles(ctx: Ctx, theme: ThemeConfig, b: BgInfo): void {
  const { kind, color, count } = theme.particles;
  if (kind === "none") return;
  const { W, H, t } = b;
  const n = Math.round(count * Math.sqrt((W * H) / (1080 * 1920)));
  for (let i = 0; i < n; i++) {
    const sp = 10 + rnd(151, i) * 26;
    const x = mod(rnd(152, i) * W + Math.sin(t * 0.35 + i * 1.7) * 44, W);
    const up = kind !== "petal";
    const y = mod(rnd(153, i) * (H + 80) + (up ? -t : t) * sp, H + 80) - 40;
    const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + rnd(154, i)) + i * 2.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (kind === "dust") {
      ctx.globalAlpha = 0.12 + 0.34 * tw;
      disc(ctx, 0, 0, 1.8 + rnd(155, i) * 3.4);
      ctx.fill();
    } else if (kind === "ember") {
      ctx.globalAlpha = 0.16 * tw;
      disc(ctx, 0, 0, 13);
      ctx.fill();
      ctx.globalAlpha = 0.85 * tw;
      disc(ctx, 0, 0, 2.8);
      ctx.fill();
    } else if (kind === "sparkle") {
      ctx.globalAlpha = 0.85 * tw * tw;
      const s = 5 + rnd(156, i) * 9;
      star(ctx, 0, 0, 4, s, s * 0.22);
      ctx.fill();
    } else if (kind === "petal") {
      ctx.globalAlpha = 0.55;
      ctx.rotate(t * (0.4 + rnd(157, i)) + i);
      ctx.scale(1, 0.55 + 0.45 * Math.cos(t * 1.2 + i));
      petal(ctx, 25, 8);
      ctx.fill();
    } else if (kind === "square") {
      ctx.globalAlpha = 0.1 + 0.24 * tw;
      const s = 6 + Math.floor(rnd(158, i) * 3) * 5;
      if (theme.motion.preset !== "step") ctx.rotate(t * 0.3 + i);
      ctx.fillRect(-s / 2, -s / 2, s, s);
    } else if (kind === "ring") {
      ctx.globalAlpha = 0.1 + 0.12 * tw;
      ctx.lineWidth = 2;
      disc(ctx, 0, 0, 22 + rnd(159, i) * 60);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export { faded };
