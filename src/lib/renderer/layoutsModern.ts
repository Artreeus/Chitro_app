import type { LayoutKind } from "../schema";
import { itemIcon } from "../iconWords";
import { choicesOf, quizTimes } from "../play/state";
import { trail } from "./cues";
import { drawBlock, drawCard, drawCover, flowing, onColor, text, type TextBlock } from "./draw";
import type { Env } from "./env";
import { drawIcon } from "./icons";
import { TAU, alpha, around, clamp, ease, faded, lerp, rnd, roundRect, span } from "./math";
import { arrivals, cardOf, digits, headline, isTall, isWide, readable, stack, subtitle, touch, uniform, visual, type Part } from "./parts";
import { countUp, measure } from "./text";

/* ------------------------------------------------------------ small helpers */

/** Accent colours in turn, for tiles that sit side by side. */
export const tint = (env: Env, i: number) => [env.theme.palette.accent, env.theme.palette.accent2, env.theme.palette.accent][i % 3];

export function iconTile(env: Env, name: string, x: number, y: number, size: number, color: string, draw = 1): void {
  const { ctx, theme } = env;
  roundRect(ctx, x, y, size, size, theme.chrome.radius < 8 ? theme.chrome.radius : size * 0.28);
  ctx.fillStyle = color;
  ctx.fill();
  drawIcon(ctx, name, x + size / 2, y + size / 2, size * 0.56, { color: onColor(color), stroke: 2.2, draw });
}

/** One short line of text as it stands, for numbers that change on every frame. */
function plainLine(env: Env, s: string, like: TextBlock): TextBlock {
  const w = measure(env.ctx, s, like.spec, like.size);
  return { ...like, raw: s, w: like.w, layout: { ...like.layout, lines: [{ width: w, tokens: [{ text: s, x: 0, w, line: 0, index: 0 }] }] } };
}

/** Confetti from one point. Every piece follows its own arc, worked out from the time alone. */
export function burst(env: Env, x: number, y: number, since: number, n = 36, reach = 1): void {
  if (since <= 0 || since > 1.6) return;
  const { ctx, theme } = env;
  const p = theme.palette;
  const c = [p.accent, p.accent2, p.hlBg, p.text];
  for (let i = 0; i < n; i++) {
    const a = rnd(401, i) * TAU;
    const v = (420 + rnd(402, i) * 760) * reach;
    const drag = 1 - Math.exp(-3.2 * since);
    ctx.save();
    ctx.globalAlpha *= clamp(1.7 - since * 1.2);
    ctx.translate(x + (Math.cos(a) * v * drag) / 3.2 * 2, y + (Math.sin(a) * v * drag) / 3.2 * 2 + 420 * since * since);
    ctx.rotate(a + since * (4 + rnd(403, i) * 9));
    ctx.fillStyle = c[i % 4];
    const s = 9 + rnd(404, i) * 13;
    if (i % 3) ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    else {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.36, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

export const plain = (env: Env) => stack(env, [visual(env, isTall(env) ? 220 : 150), headline(env, { max: isTall(env) ? 160 : 130, delay: 0.15 }), subtitle(env)]);

/* -------------------------------------------------------------- layouts */

/** Tiles with an icon each. The one being spoken about lights up. */
function featureGrid(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const items = scene.items.filter(Boolean).slice(0, 6);
  if (!items.length) return plain(env);
  const tall = isTall(env);
  const n = items.length;
  const head = headline(env, { max: tall ? 120 : 88, h: box.h * 0.27, lines: 3 });
  const cols = isWide(env) ? (n === 4 ? 4 : Math.min(3, n)) : n === 1 ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const gap = tall ? 28 : 24;
  const cw = (box.w - gap * (cols - 1)) / cols;
  const room = box.h - (head?.h ?? 0) - 56;
  // A tile alone on the last row lies flat across it, so that row can be lower.
  const alone = cols > 1 && n % cols === 1;
  const units = rows - (alone ? 0.36 : 0);
  const rh = clamp((room - gap * (rows - 1)) / units, 130, tall ? 320 : 300);
  const highOf = (i: number) => (alone && i === n - 1 ? rh * 0.64 : rh);
  const side = rh < 190;
  const pad = side ? 26 : 34;
  const mark = side ? Math.min(rh - pad * 2, 78) : Math.min(rh * 0.36, 104);
  const at = arrivals(env, items);
  const spans = items.map((_, i) => (alone && i === n - 1 ? box.w : cw));
  const blocks = uniform(env, items, side ? cw - pad * 2 - mark - 20 : cw - pad * 2, side ? rh - 24 : rh - pad * 2 - mark - 16, tall ? 52 : 46, { ...theme.type.body, latinWeight: theme.type.body.latinWeight }, 3);
  // The flat tile has room for its words on one line, at the size the others use.
  if (alone) blocks[n - 1] = text(env, items[n - 1], theme.type.body, { maxWidth: box.w - pad * 2 - mark - 24, maxHeight: rh * 0.64 - 24, max: blocks[0].size, min: 18, maxLines: 2 });
  const live = at.reduce((m, d, i) => (lt >= d ? i : m), -1);
  stack(env, [
    head,
    {
      h: units * rh + (rows - 1) * gap,
      gap: 56,
      draw: (y0) =>
        items.forEach((_, i) => {
          const p = span(lt, at[i], 0.7);
          if (p <= 0) return;
          const w = spans[i];
          const x = box.x + (i % cols) * (cw + gap);
          const y = y0 + Math.floor(i / cols) * (rh + gap);
          const h = highOf(i);
          const on = i === live && n > 1;
          const s = (0.7 + 0.3 * ease.spring(p)) * (on ? 1 + 0.025 * ease.outCubic(clamp(p * 2)) : 1);
          faded(ctx, clamp(p * 4), () =>
            around(ctx, x + w / 2, y + h / 2, s, 0, () => {
              drawCard(env, x, y, w, h, { emphasis: on });
              const c = tint(env, i);
              const b = blocks[i];
              if (side || w > cw) {
                iconTile(env, itemIcon(scene.itemIcons, items, i), x + pad, y + (h - mark) / 2, mark, c, span(lt, at[i] + 0.12, 0.6));
                drawBlock(env, b, x + pad + mark + 24, y + (h - b.h) / 2, { color: pal.cardText, motion: "none" });
              } else {
                iconTile(env, itemIcon(scene.itemIcons, items, i), x + pad, y + pad, mark, c, span(lt, at[i] + 0.12, 0.6));
                drawBlock(env, b, x + pad, y + rh - pad - b.h + 4, { color: pal.cardText, motion: "none" });
              }
            }),
          );
        }),
    },
  ]);
}

/** A number inside a ring that fills to its percentage. */
function progressRing(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const value = scene.stat?.value || /[\d০-৯][\d০-৯,.]*\s*%?/.exec(scene.headline)?.[0]?.trim() || (env.bn ? "১০০%" : "100%");
  const latin = value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const share = /([\d.]+)\s*%/.exec(latin)?.[1];
  const target = share === undefined ? 1 : clamp(Number(share) / 100);
  const wide = isWide(env);
  const R = wide ? Math.min(box.h * 0.42, 300) : Math.min(box.w * 0.34, box.h * (isTall(env) ? 0.25 : 0.27), 330);
  const thick = R * 0.17;
  const p = ease.inOutCubic(span(lt, 0.2, 1.5));
  const ring = (cx: number, cy: number) => {
    const s = 0.7 + 0.3 * ease.spring(span(lt, 0, 0.8));
    faded(ctx, clamp(lt * 5), () =>
      around(ctx, cx, cy, s, 0, () => {
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU - Math.PI / 2 + lt * 0.05;
          ctx.globalAlpha = i / 60 <= target * p ? 0.75 : 0.2;
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = i % 5 ? 2.5 : 5;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26));
          ctx.lineTo(cx + Math.cos(a) * (R + (i % 5 ? 38 : 48)), cy + Math.sin(a) * (R + (i % 5 ? 38 : 48)));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = alpha(theme.background.stops[0].color, 0.55);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.fill();
        ctx.lineCap = "round";
        ctx.lineWidth = thick;
        ctx.strokeStyle = alpha(pal.text, 0.16);
        ctx.beginPath();
        ctx.arc(cx, cy, R - thick / 2, 0, TAU);
        ctx.stroke();
        const end = -Math.PI / 2 + TAU * Math.max(0.004, target * p);
        ctx.strokeStyle = theme.type.highlight === "gradient" ? flowing(ctx, theme, { x: cx - R, w: R * 2, t: env.t }) : pal.accent;
        ctx.beginPath();
        ctx.arc(cx, cy, R - thick / 2, -Math.PI / 2, end);
        ctx.stroke();
        ctx.fillStyle = onColor(pal.accent);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(end) * (R - thick / 2), cy + Math.sin(end) * (R - thick / 2), thick * 0.2, 0, TAU);
        ctx.fill();
        const spec = { ...theme.type.display, tracking: Math.min(0, theme.type.display.tracking) };
        const like = text(env, value.replace(/\s+/g, "\u00a0"), spec, { maxWidth: R * 1.36, maxHeight: R * 0.9, max: R * 0.72, min: 30, maxLines: 1 });
        drawBlock({ ...env, lt: 99 }, plainLine(env, countUp(value, p), like), cx - like.w / 2, cy - like.h / 2, { align: "center", motion: "title", plain: theme.type.effect === "hollow" });
      }),
    );
    if (target >= 0.5) burst(env, cx, cy - R * 0.2, lt - 1.55, 30, 0.9);
  };
  if (wide) {
    const w = box.w - R * 2 - 170;
    const x = box.x + R * 2 + 170;
    ring(box.x + R + 40, box.y + box.h / 2);
    stack(env, [headline(env, { max: 124, w, x, h: box.h * 0.66, delay: 0.35, align: "left" }), subtitle(env, { raw: scene.stat?.label || scene.subtitle, w, x, max: 44, delay: 0.9, align: "left" })]);
    return;
  }
  stack(env, [
    { h: R * 2 + 70, draw: (y) => ring(box.x + box.w / 2, y + R + 35) },
    { ...(headline(env, { max: isTall(env) ? 118 : 84, h: box.h * 0.32, delay: 0.4, align: "center" }) ?? { h: 0, draw: () => {} }), gap: isTall(env) ? 60 : 30 },
    subtitle(env, { raw: scene.stat?.label || scene.subtitle, max: 44, delay: 0.9, align: "center" }),
  ]);
}

/** A line that draws itself from one value to the next. */
function lineChart(env: Env): void {
  const { ctx, theme, scene, box, lt, bn } = env;
  const pal = theme.palette;
  const pts = scene.bars.slice(0, 6);
  if (pts.length < 2) return plain(env);
  const tall = isTall(env);
  const head = headline(env, { max: tall ? 112 : 78, h: box.h * 0.28, lines: 3 });
  const h = Math.min(box.h - (head?.h ?? 0) - 56, tall ? 760 : 520);
  const lo = Math.min(...pts.map((p) => p.value));
  const hi = Math.max(...pts.map((p) => p.value));
  const floor = lo >= 0 ? Math.min(lo, hi * 0.25) * 0.4 : lo * 1.15;
  const at = arrivals(env, pts.map((p) => p.label), (i) => 0.5 + (i * Math.min(2.4, env.dur * 0.45)) / (pts.length - 1));
  const go = trail(at, lt);
  const best = pts.reduce((m, p, i) => (p.value > pts[m].value ? i : m), 0);
  const fmt = (v: number) => {
    const s = v.toLocaleString(bn ? "bn-BD" : "en-US", { maximumFractionDigits: 2 });
    return s + (scene.unit ? (/^[%°]/.test(scene.unit) ? scene.unit : ` ${scene.unit}`) : "");
  };
  const ink = readable(env, pal.accent);
  stack(env, [
    head,
    {
      h,
      gap: 56,
      draw: (y) => {
        const show = ease.outExpo(span(lt, 0.15, 0.7));
        faded(ctx, show, () => {
          ctx.translate(0, (1 - show) * 60);
          drawCard(env, box.x, y, box.w, h);
          const pad = tall ? 54 : 46;
          const slot = (box.w - pad * 2) / pts.length;
          const labels = uniform(env, pts.map((p) => p.label || " "), slot - 12, 80, tall ? 34 : 30, theme.type.body, 2);
          const lh = Math.max(...labels.map((l) => l.h));
          const top = y + pad + 70;
          const bottom = y + h - pad - lh - 26;
          const X = (i: number) => box.x + pad + slot * (i + 0.5);
          const Y = (v: number) => lerp(bottom, top, (v - floor) / Math.max(1e-6, hi - floor));
          ctx.strokeStyle = alpha(pal.cardText, 0.12);
          ctx.lineWidth = 2;
          for (let i = 0; i <= 3; i++) {
            const gy = lerp(bottom, top, i / 3);
            ctx.beginPath();
            ctx.moveTo(box.x + pad, gy);
            ctx.lineTo(box.x + box.w - pad, gy);
            ctx.stroke();
          }
          const curve = () => {
            ctx.moveTo(X(0), Y(pts[0].value));
            for (let i = 1; i < pts.length; i++) {
              const mx = (X(i - 1) + X(i)) / 2;
              ctx.bezierCurveTo(mx, Y(pts[i - 1].value), mx, Y(pts[i].value), X(i), Y(pts[i].value));
            }
          };
          const edge = lerp(X(0), X(pts.length - 1), lt < at[0] ? 0 : go);
          if (lt >= at[0]) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(box.x, y, edge - box.x, h);
            ctx.clip();
            const g = ctx.createLinearGradient(0, top, 0, bottom);
            g.addColorStop(0, alpha(pal.accent, 0.42));
            g.addColorStop(1, alpha(pal.accent, 0.02));
            ctx.beginPath();
            curve();
            ctx.lineTo(X(pts.length - 1), bottom);
            ctx.lineTo(X(0), bottom);
            ctx.closePath();
            ctx.fillStyle = g;
            ctx.fill();
            ctx.beginPath();
            curve();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 11;
            ctx.lineJoin = "round";
            ctx.stroke();
            ctx.restore();
          }
          pts.forEach((p, i) => {
            faded(ctx, clamp((lt - 0.3 - i * 0.06) * 3), () => drawBlock(env, labels[i], X(i) - (slot - 12) / 2, bottom + 26, { align: "center", color: i === best && go * (pts.length - 1) >= i ? pal.cardText : pal.cardMuted, motion: "none" }));
            const q = lt < at[0] || edge < X(i) - 2 ? 0 : span(lt, at[i], 0.6);
            if (q <= 0) return;
            const lead = i === best;
            around(ctx, X(i), Y(p.value), ease.spring(q), 0, () => {
              if (lead) {
                ctx.fillStyle = alpha(pal.accent, 0.26 + 0.12 * Math.sin(env.t * 4));
                ctx.beginPath();
                ctx.arc(X(i), Y(p.value), 30, 0, TAU);
                ctx.fill();
              }
              ctx.fillStyle = ink;
              ctx.beginPath();
              ctx.arc(X(i), Y(p.value), lead ? 17 : 12, 0, TAU);
              ctx.fill();
              ctx.fillStyle = pal.cardText === "#ffffff" ? "#ffffff" : onColor(ink);
              ctx.beginPath();
              ctx.arc(X(i), Y(p.value), lead ? 7 : 5, 0, TAU);
              ctx.fill();
            });
            const v = text(env, fmt(p.value), theme.type.display, { maxWidth: slot * 1.06, maxHeight: 70, max: lead ? (tall ? 52 : 46) : tall ? 40 : 34, min: 18, maxLines: 1 });
            faded(ctx, clamp(q * 3), () => drawBlock(env, v, X(i) - v.w / 2, Y(p.value) - v.h - 30 - (1 - ease.outExpo(q)) * -20, { align: "center", color: lead ? ink : pal.cardText, motion: "none" }));
          });
        });
      },
    },
  ]);
}

/** "1952: something happened" becomes a date and what happened. */
export function splitMoment(item: string): { when: string; what: string } {
  const m = /^(.{1,18}?)\s*(?::|–|—|\s-\s)\s*(.+)$/u.exec(item.trim());
  return m ? { when: m[1].trim(), what: m[2].trim() } : { when: "", what: item.trim() };
}

function timeline(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const items = scene.items.filter(Boolean).slice(0, 5);
  if (!items.length) return plain(env);
  const n = items.length;
  const parts = items.map(splitMoment);
  const head = headline(env, { max: isTall(env) ? 116 : 84, h: box.h * 0.25, lines: 2 });
  const at = arrivals(env, items);
  const go = lt < at[0] ? 0 : trail(at, lt);
  const live = at.reduce((m, d, i) => (lt >= d ? i : m), -1);
  const node = (x: number, y: number, i: number) => {
    const q = span(lt, at[i], 0.6);
    if (q <= 0) return;
    around(ctx, x, y, ease.spring(q), 0, () => {
      if (i === live) {
        const w = (env.t * 0.8) % 1;
        ctx.strokeStyle = alpha(pal.accent, 0.6 * (1 - w));
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, 20 + w * 28, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, TAU);
      ctx.fill();
      ctx.fillStyle = theme.background.stops[0].color;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, TAU);
      ctx.fill();
    });
  };
  const when = (i: number) => parts[i].when || digits(env, i + 1);

  if (isWide(env)) {
    const cw = box.w / n;
    const h = Math.min(box.h - (head?.h ?? 0) - 50, 500);
    const half = h / 2 - 46;
    const dates = uniform(env, parts.map((_, i) => when(i)), cw - 50, 74, 58, theme.type.display, 1);
    const texts = uniform(env, parts.map((p) => p.what), cw - 64, half - dates[0].h - 34, 40, theme.type.body, 3);
    stack(env, [
      head,
      {
        h,
        gap: 50,
        draw: (y) => {
          const cy = y + h / 2;
          ctx.fillStyle = alpha(pal.text, 0.2);
          ctx.fillRect(box.x, cy - 3, box.w, 6);
          ctx.fillStyle = pal.accent;
          ctx.fillRect(box.x, cy - 3, n > 1 ? cw / 2 + (box.w - cw) * go : box.w * go, 6);
          items.forEach((_, i) => {
            const x = box.x + cw * (i + 0.5);
            const q = ease.outExpo(span(lt, at[i], 0.7));
            node(x, cy, i);
            if (q <= 0) return;
            const up = i % 2 === 0;
            const bh = dates[i].h + texts[i].h + 40;
            const by = up ? cy - 44 - bh : cy + 44;
            faded(ctx, q, () => {
              ctx.translate(0, (up ? 1 : -1) * (1 - q) * 40);
              drawCard(env, x - cw / 2 + 12, by, cw - 24, bh, { emphasis: i === live, radius: Math.min(theme.chrome.radius, 28) });
              drawBlock(env, dates[i], x - dates[i].w / 2, by + 16, { align: "center", color: readable(env, pal.accent), motion: "none" });
              drawBlock(env, texts[i], x - texts[i].w / 2, by + 20 + dates[i].h, { align: "center", color: pal.cardText, motion: "none" });
            });
          });
        },
      },
    ]);
    return;
  }

  const room = Math.min(box.h - (head?.h ?? 0) - 56, n * (isTall(env) ? 236 : 150));
  const each = room / n;
  const x0 = box.x + 24;
  const tx = box.x + 84;
  const tw = box.w - 84;
  const inline = each < 150;
  const dates = uniform(env, parts.map((_, i) => when(i)), inline ? tw * 0.3 : tw - 60, inline ? each - 40 : each * 0.34, isTall(env) ? 66 : 48, theme.type.display, 1);
  const dw = Math.max(...dates.map((d) => d.layout.width)) + 26;
  const texts = uniform(env, parts.map((p) => p.what), inline ? tw - dw - 60 : tw - 60, inline ? each - 34 : each * 0.44, isTall(env) ? 50 : 38, theme.type.body, 2);
  stack(env, [
    head,
    {
      h: room,
      gap: 56,
      draw: (y) => {
        const y0 = y + each / 2;
        const y1 = y + room - each / 2;
        ctx.fillStyle = alpha(pal.text, 0.2);
        ctx.fillRect(x0 - 3, y, 6, room);
        ctx.fillStyle = pal.accent;
        if (lt >= at[0]) ctx.fillRect(x0 - 3, y, 6, y0 - y + (y1 - y0) * (n > 1 ? go : 1));
        items.forEach((_, i) => {
          const cy = y + each * (i + 0.5);
          const q = ease.outExpo(span(lt, at[i], 0.7));
          node(x0, cy, i);
          if (q <= 0) return;
          faded(ctx, q, () => {
            ctx.translate((1 - q) * 90, 0);
            const h = each - 22;
            drawCard(env, tx, cy - h / 2, tw, h, { emphasis: i === live, radius: Math.min(theme.chrome.radius, 34) });
            const color = readable(env, pal.accent);
            if (inline) {
              drawBlock(env, dates[i], tx + 26, cy - dates[i].h / 2, { color, motion: "none" });
              drawBlock(env, texts[i], tx + 26 + dw, cy - texts[i].h / 2, { color: pal.cardText, motion: "none" });
            } else {
              const all = dates[i].h + texts[i].h + 4;
              drawBlock(env, dates[i], tx + 32, cy - all / 2, { color, motion: "none" });
              drawBlock(env, texts[i], tx + 32, cy - all / 2 + dates[i].h + 4, { color: pal.cardText, motion: "none" });
            }
          });
        });
      },
    },
  ]);
}

/** Phone notifications that land one after another while a bell counts them. */
function notifications(full: Env): void {
  const col = Math.min(full.box.w, 1080);
  const env = { ...full, box: { ...full.box, x: full.box.x + (full.box.w - col) / 2, w: col } };
  const { ctx, theme, scene, box, lt, bn } = env;
  const pal = theme.palette;
  const items = scene.items.filter(Boolean).slice(0, 5);
  if (!items.length) return plain(env);
  const tall = isTall(env);
  const at = arrivals(env, items);
  const n = items.length;
  const head = headline(env, { max: tall ? 108 : 78, h: box.h * 0.24, lines: 2, align: "center" });
  const bell = tall ? 150 : 0;
  const gap = tall ? 24 : 18;
  const room = box.h - (head?.h ?? 0) - (bell ? bell + 44 : 0) - 50;
  const rh = clamp((room - gap * (n - 1)) / n, 84, tall ? 176 : 138);
  const mark = rh * 0.56;
  const now = text(env, bn ? "এখন" : "now", theme.type.body, { maxWidth: 160, maxHeight: 60, max: tall ? 30 : 26, min: 16, maxLines: 1 });
  const blocks = uniform(env, items, box.w - mark - 90 - now.layout.width - 40, rh - 22, tall ? 48 : 40, theme.type.body, 2);
  const seen = at.filter((d) => lt >= d).length;
  const last = seen ? at[seen - 1] : -9;
  stack(env, [
    bell
      ? {
          h: bell,
          draw: (y) => {
            const cx = box.x + box.w / 2;
            const cy = y + bell / 2;
            const ring = Math.exp(-(lt - last) * 4) * Math.sin((lt - last) * 26) * 0.32;
            around(ctx, cx, cy, ease.spring(span(lt, 0, 0.7)), 0, () => {
              around(ctx, cx, cy - bell * 0.3, 1, ring, () => iconTile(env, scene.icon || "bell", cx - bell / 2, cy - bell / 2, bell, pal.accent));
              if (seen) {
                const s = 1 + 0.5 * Math.exp(-(lt - last) * 9);
                around(ctx, cx + bell * 0.46, cy - bell * 0.42, s, 0, () => {
                  ctx.fillStyle = "#ff2d46";
                  ctx.beginPath();
                  ctx.arc(cx + bell * 0.46, cy - bell * 0.42, 34, 0, TAU);
                  ctx.fill();
                  const c = text(env, digits(env, seen), theme.type.body, { maxWidth: 60, maxHeight: 60, max: 42, min: 20, maxLines: 1 });
                  drawBlock(env, c, cx + bell * 0.46 - c.w / 2, cy - bell * 0.42 - c.h / 2, { align: "center", color: "#ffffff", motion: "none" });
                });
              }
            });
          },
        }
      : null,
    head && { ...head, gap: 44 },
    {
      h: n * rh + gap * (n - 1),
      gap: 50,
      draw: (y0) =>
        items.forEach((_, i) => {
          const p = span(lt, at[i], 0.75);
          if (p <= 0) return;
          const y = y0 + i * (rh + gap);
          const e = ease.spring(p);
          faded(ctx, clamp(p * 5), () => {
            ctx.translate(0, (1 - e) * -90);
            around(ctx, box.x + box.w / 2, y + rh / 2, 0.86 + 0.14 * e, 0, () => {
              drawCard(env, box.x, y, box.w, rh, { radius: Math.min(theme.chrome.radius, rh * 0.32), emphasis: i === seen - 1 && lt - last < 1.1 });
              iconTile(env, itemIcon(scene.itemIcons, items, i), box.x + (rh - mark) / 2, y + (rh - mark) / 2, mark, tint(env, i));
              drawBlock(env, blocks[i], box.x + rh + 8, y + (rh - blocks[i].h) / 2, { color: pal.cardText, motion: "none" });
              drawBlock(env, now, box.x + box.w - now.layout.width - 30, y + 14, { color: pal.cardMuted, motion: "none" });
            });
          });
        }),
    },
  ]);
}

/** Your own words as a post, with a heart that gets tapped. */
function socialPost(env: Env): void {
  const { ctx, theme, scene, box, lt, project, bn, dur } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const w = Math.min(box.w, tall ? 912 : 1080);
  const x = box.x + (box.w - w) / 2;
  const pad = tall ? 54 : 44;
  const av = tall ? 104 : 84;
  const name = scene.attribution || project.options.handle || (bn ? "আপনার নাম" : "Your name");
  const who = text(env, name, theme.type.display, { maxWidth: w - pad * 2 - av - 120, maxHeight: 60, max: tall ? 46 : 38, min: 22, maxLines: 1 });
  const sub = scene.subtitle ? text(env, scene.subtitle, theme.type.body, { maxWidth: w - pad * 2 - av - 40, maxHeight: 46, max: tall ? 32 : 28, min: 18, maxLines: 1 }) : null;
  const img = cardOf(env);
  const ih = img ? Math.min((w - pad * 2) * 0.62, box.h * 0.4) : 0;
  const foot = tall ? 92 : 76;
  const spec = { ...theme.type.display, leading: Math.max(1.16, theme.type.display.leading) };
  const body = text(env, scene.headline || " ", spec, { maxWidth: w - pad * 2, maxHeight: box.h - pad * 2 - av - foot - ih - 90, max: tall ? (img ? 68 : 92) : 74, min: 28, emphasis: scene.highlight, emphasisPad: 0.12 });
  const h = pad * 2 + av + 36 + body.h + (img ? ih + 34 : 0) + 34 + foot;
  const likes = scene.stat?.value ?? "";
  const tap = Math.min(1.7, dur * 0.5);
  stack(env, [
    {
      h,
      draw: (y) => {
        const p = ease.spring(span(lt, 0, 0.9));
        faded(ctx, clamp(lt * 5), () => {
          ctx.translate(0, (1 - p) * 120);
          around(ctx, x + w / 2, y + h / 2, 0.9 + 0.1 * p, 0, () => {
            drawCard(env, x, y, w, h);
            const ax = x + pad + av / 2;
            const ay = y + pad + av / 2;
            ctx.fillStyle = theme.type.highlight === "gradient" ? flowing(ctx, theme, { x: ax - av / 2, w: av, t: env.t }) : pal.accent;
            ctx.beginPath();
            ctx.arc(ax, ay, av / 2, 0, TAU);
            ctx.fill();
            drawIcon(ctx, scene.icon || "user-round", ax, ay, av * 0.54, { color: onColor(pal.accent), stroke: 2.1 });
            const ty = ay - (who.h + (sub?.h ?? 0)) / 2;
            drawBlock(env, who, x + pad + av + 24, ty, { color: pal.cardText, motion: "none" });
            if (sub) drawBlock(env, sub, x + pad + av + 24, ty + who.h, { color: pal.cardMuted, motion: "none" });
            ctx.fillStyle = alpha(pal.cardText, 0.55);
            for (let i = 0; i < 3; i++) {
              ctx.beginPath();
              ctx.arc(x + w - pad - 8 - i * 20, ay, 5.5, 0, TAU);
              ctx.fill();
            }
            let cy = y + pad + av + 36;
            drawBlock(env, body, x + pad, cy, { color: pal.cardText, highlight: scene.highlight, motion: "title", delay: 0.35, plain: true });
            cy += body.h + 34;
            if (img) {
              ctx.save();
              roundRect(ctx, x + pad, cy, w - pad * 2, ih, Math.min(theme.chrome.radius, 30));
              ctx.clip();
              drawCover(ctx, img, { x: x + pad, y: cy, w: w - pad * 2, h: ih }, 1 + 0.07 * clamp(lt / dur));
              ctx.restore();
              cy += ih + 34;
            }
            ctx.fillStyle = alpha(pal.cardText, 0.14);
            ctx.fillRect(x + pad, cy - 17, w - pad * 2, 2);
            const hy = cy + foot / 2;
            const hx = x + pad + 28;
            const liked = lt >= tap;
            const s = liked ? 1 + 0.7 * Math.exp(-(lt - tap) * 7) * Math.cos((lt - tap) * 14) : 1;
            around(ctx, hx, hy, s, 0, () => {
              if (liked) {
                ctx.save();
                ctx.translate(hx, hy + 2);
                ctx.fillStyle = "#ff2d55";
                ctx.beginPath();
                const r = 27;
                ctx.moveTo(0, r * 0.86);
                ctx.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.8, -r * 1.35, 0, -r * 0.42);
                ctx.bezierCurveTo(r * 0.8, -r * 1.35, r * 1.7, -r * 0.2, 0, r * 0.86);
                ctx.fill();
                ctx.restore();
              } else drawIcon(ctx, "heart", hx, hy, 58, { color: pal.cardMuted, stroke: 2 });
            });
            let nx = hx + 48;
            if (likes) {
              const like = text(env, likes, theme.type.body, { maxWidth: 260, maxHeight: 60, max: tall ? 40 : 34, min: 18, maxLines: 1 });
              drawBlock(env, plainLine(env, countUp(likes, ease.outExpo(span(lt, tap, 1.4))), like), nx, hy - like.h / 2, { color: pal.cardText, motion: "none" });
              nx += like.layout.width + 48;
            } else nx += 34;
            drawIcon(ctx, "message-circle", nx + 20, hy, 54, { color: pal.cardMuted, stroke: 2 });
            drawIcon(ctx, "send", nx + 118, hy, 50, { color: pal.cardMuted, stroke: 2 });
            drawIcon(ctx, "bookmark", x + w - pad - 24, hy, 52, { color: pal.cardMuted, stroke: 2 });
          });
        });
        // Little hearts float up after the tap.
        const f = lt - tap;
        if (f > 0 && f < 2.2)
          for (let i = 0; i < 9; i++) {
            const q = clamp((f - i * 0.09) / 1.5);
            if (q <= 0 || q >= 1) continue;
            const size = 22 + rnd(411, i) * 34;
            ctx.save();
            ctx.globalAlpha *= 1 - q;
            ctx.fillStyle = i % 2 ? "#ff2d55" : "#ff7a9c";
            ctx.translate(x + pad + 28 + (rnd(412, i) - 0.4) * 200 * q + Math.sin(q * 6 + i) * 16, y + h - pad - foot / 2 - q * (260 + rnd(413, i) * 260));
            ctx.beginPath();
            ctx.moveTo(0, size * 0.43);
            ctx.bezierCurveTo(-size * 0.85, -size * 0.1, -size * 0.4, -size * 0.68, 0, -size * 0.21);
            ctx.bezierCurveTo(size * 0.4, -size * 0.68, size * 0.85, -size * 0.1, 0, size * 0.43);
            ctx.fill();
            ctx.restore();
          }
      },
    },
  ]);
}

/** The wrong idea gets crossed out, then the right one arrives. */
function mythFact(env: Env): void {
  const { ctx, theme, scene, box, lt, dur, bn } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const c = scene.comparison ?? { leftTitle: scene.headline, leftItems: [], rightTitle: scene.subtitle, rightItems: [] };
  const own = !!scene.comparison;
  const sides = [
    { raw: c.leftTitle || scene.headline || " ", tag: bn ? "ভুল ধারণা" : "Myth", icon: "x", color: "#e5304a" },
    { raw: c.rightTitle || scene.subtitle || " ", tag: bn ? "আসল কথা" : "Fact", icon: "check", color: "#12a56b" },
  ];
  const at = arrivals(env, sides.map((s) => s.raw), (i) => (i ? clamp(dur * 0.45, 1.3, 2.8) : 0.3));
  const cross = Math.max(at[0] + 0.7, at[1] - 0.45);
  const head = own ? headline(env, { max: tall ? 92 : 72, h: box.h * 0.2, lines: 2 }) : null;
  const gap = tall ? 78 : 70;
  const pw = tall || !isWide(env) ? box.w : (box.w - gap) / 2;
  const row = isWide(env);
  const room = box.h - (head ? head.h + 72 : 40);
  const maxH = row ? Math.min(room, 560) : (room - gap) / 2;
  const pad = tall ? 50 : 40;
  const texts = uniform(env, sides.map((s) => s.raw), pw - pad * 2, maxH - pad * 2 - 20, tall ? 86 : 64, theme.type.display, 4);
  const h = clamp(Math.max(...texts.map((t) => t.h)) + pad * 2 + 24, 180, maxH);
  stack(env, [
    head,
    {
      h: row ? h : h * 2 + gap,
      gap: 72,
      draw: (y0) =>
        sides.forEach((s, i) => {
          const p = span(lt, at[i], 0.8);
          if (p <= 0) return;
          const e = ease.spring(p);
          const x = row ? box.x + i * (pw + gap) : box.x;
          const y = row ? y0 : y0 + i * (h + gap);
          const out = i === 0 ? ease.outCubic(span(lt, cross, 0.5)) : 0;
          faded(ctx, clamp(p * 4) * (1 - 0.42 * out), () =>
            around(ctx, x + pw / 2, y + h / 2, (0.84 + 0.16 * e) * (1 - 0.03 * out), i ? (1 - e) * 0.05 : -0.012 * out, () => {
              drawCard(env, x, y, pw, h, { emphasis: i === 1 });
              const b = texts[i];
              const ty = y + (h - b.h) / 2 + 10;
              drawBlock(env, b, x + pad, ty, { align: "center", color: pal.cardText, motion: "none" });
              if (i === 0 && out > 0) {
                ctx.strokeStyle = s.color;
                ctx.lineWidth = Math.max(7, b.size * 0.1);
                ctx.lineCap = "round";
                b.layout.lines.forEach((l, k) => {
                  const q = clamp(out * b.layout.lines.length - k);
                  if (q <= 0) return;
                  const lx = x + pad + (b.w - l.width) / 2;
                  const ly = ty + (k + 0.54) * b.layout.lineHeight;
                  ctx.beginPath();
                  ctx.moveTo(lx - 12, ly + 5);
                  ctx.lineTo(lx - 12 + (l.width + 24) * q, ly - 5);
                  ctx.stroke();
                });
              }
              // The label is stamped on the card's top edge.
              const stamp = ease.outBack(span(lt, at[i] + 0.25, 0.4));
              const t = text(env, s.tag, theme.type.body, { maxWidth: pw * 0.7, maxHeight: 70, max: tall ? 42 : 36, min: 20, maxLines: 1 });
              const tw = t.layout.width + 104;
              const tx = x + 36;
              around(ctx, tx + tw / 2, y, stamp, i ? 0.02 : -0.03, () => {
                roundRect(ctx, tx, y - 36, tw, 72, theme.chrome.radius < 8 ? 4 : 36);
                ctx.fillStyle = s.color;
                ctx.fill();
                if (theme.chrome.card === "brutal") {
                  ctx.strokeStyle = pal.cardBorder;
                  ctx.lineWidth = 5;
                  ctx.stroke();
                }
                drawIcon(ctx, s.icon, tx + 40, y, 38, { color: "#ffffff", stroke: 3.4, draw: span(lt, at[i] + 0.4, 0.35) });
                drawBlock(env, t, tx + 70, y - t.h / 2, { color: "#ffffff", motion: "none" });
              });
            }),
          );
          if (i === 1) burst(env, x + pw / 2, y + h * 0.2, lt - at[1] - 0.2, 26, 0.8);
        }),
    },
  ]);
}

const LETTERS = { en: ["A", "B", "C", "D"], bn: ["ক", "খ", "গ", "ঘ"] };

/** A question with choices and a timer. The right answer lights up near the end. */
function quiz(env: Env): void {
  const { ctx, theme, scene, box, lt, dur, bn } = env;
  const pal = theme.palette;
  const items = choicesOf(scene);
  if (!items.length) return plain(env);
  const tall = isTall(env);
  const n = items.length;
  const pick = env.play?.picks[scene.id];
  const head = headline(env, { max: tall ? 124 : 88, h: box.h * 0.34, lines: 4 });
  const cols = tall ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const gap = tall ? 26 : 22;
  const cw = (box.w - gap * (cols - 1)) / cols;
  const room = box.h - (head?.h ?? 0) - 130;
  const rh = clamp((room - gap * (rows - 1)) / rows, 84, tall ? 166 : 150);
  const { at, ready, reveal } = quizTimes(scene, env.project.words, dur);
  const right = scene.answer >= 0 && scene.answer < n ? scene.answer : -1;
  // Seconds since the answer came out: when the voice says it, or when the viewer taps.
  const since = env.play ? (pick ? env.play.clock - pick.at : -1) : lt - reveal;
  const told = since >= 0;
  const mark = rh * 0.58;
  const blocks = uniform(env, items, cw - rh - 100, rh - 22, tall ? 54 : 44, theme.type.body, 2);
  const letters = LETTERS[bn ? "bn" : "en"];
  const good = "#12a56b";
  const bad = "#e5484d";
  let spot: [number, number] | null = null;
  const bar: Part = {
    h: 18,
    gap: 44,
    draw: (y) => {
      // Whoever plays has all the time they need, so the bar only breathes.
      const left = env.play ? (pick ? 0 : 0.5 + 0.5 * Math.sin(env.t * 2.2) ** 2) : right < 0 ? 1 - span(lt, ready, Math.max(0.5, dur - ready)) : 1 - span(lt, ready, reveal - ready);
      faded(ctx, clamp((lt - 0.4) * 3), () => {
        roundRect(ctx, box.x, y, box.w, 18, 9);
        ctx.fillStyle = alpha(pal.text, 0.16);
        ctx.fill();
        if (left > 0.01) {
          roundRect(ctx, box.x, y, Math.max(18, box.w * left), 18, 9);
          ctx.fillStyle = !env.play && left < 0.3 ? "#ff4d5e" : pal.accent;
          ctx.fill();
        }
      });
    },
  };
  stack(env, [
    head,
    bar,
    {
      h: rows * rh + (rows - 1) * gap,
      gap: 36,
      draw: (y0) =>
        items.forEach((_, i) => {
          const p = span(lt, at[i], 0.6);
          if (p <= 0) return;
          const x = box.x + (i % cols) * (cw + gap);
          const y = y0 + Math.floor(i / cols) * (rh + gap);
          const e = ease.outExpo(p);
          const mine = i === pick?.index;
          const won = told && (right < 0 ? mine : i === right);
          const wrong = told && mine && !won;
          const lost = told && !won && !wrong;
          const s = won ? 1 + 0.06 * ease.spring(span(since, 0, 0.6)) : 1;
          if (won && (!env.play || mine)) spot = [x + cw * 0.86, y + rh / 2];
          if (p >= 1 && !pick) touch(env, "pick", i, items[i], x, y, cw, rh);
          const full = won ? (right < 0 ? pal.accent : good) : wrong ? bad : undefined;
          const ink = full ? onColor(full) : pal.cardText;
          faded(ctx, clamp(p * 3) * (lost ? 1 - 0.62 * span(since, 0, 0.35) : 1), () => {
            // A wrong answer shakes its head.
            const shake = wrong ? Math.sin(since * 34) * 16 * Math.exp(-since * 6) : 0;
            ctx.translate((1 - e) * (i % 2 ? 90 : -90) + shake, 0);
            around(ctx, x + cw / 2, y + rh / 2, s, 0, () => {
              const flat = theme.chrome.card === "flat";
              drawCard(env, x, y, cw, rh, { radius: Math.min(theme.chrome.radius, rh / 2), fill: full, border: full && !flat ? ink : undefined, emphasis: !!full });
              const mx = x + rh / 2;
              const my = y + rh / 2;
              ctx.fillStyle = full ? ink : tint(env, i);
              if (theme.chrome.radius < 8) ctx.fillRect(mx - mark / 2, my - mark / 2, mark, mark);
              else {
                ctx.beginPath();
                ctx.arc(mx, my, mark / 2, 0, TAU);
                ctx.fill();
              }
              if (full) drawIcon(ctx, won ? "check" : "x", mx, my, mark * 0.66, { color: full, stroke: 3.6, draw: span(since, 0.08, 0.3) });
              else {
                const l = text(env, letters[i], theme.type.display, { maxWidth: mark, maxHeight: mark, max: mark * 0.6, min: 16, maxLines: 1 });
                drawBlock(env, l, mx - l.w / 2, my - l.h / 2, { align: "center", color: onColor(tint(env, i)), motion: "none" });
              }
              drawBlock(env, blocks[i], x + rh + 12, y + (rh - blocks[i].h) / 2, { color: ink, motion: "none" });
            });
          });
        }),
    },
  ]);
  const hit = spot as [number, number] | null;
  if (hit) burst(env, hit[0], hit[1], since - 0.05, 44);
}

export const MODERN_LAYOUTS = {
  "feature-grid": featureGrid,
  "progress-ring": progressRing,
  "line-chart": lineChart,
  timeline,
  notifications,
  "social-post": socialPost,
  "myth-fact": mythFact,
  quiz,
} satisfies Partial<Record<LayoutKind, (env: Env) => void>>;

