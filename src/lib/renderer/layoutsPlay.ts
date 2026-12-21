import type { LayoutKind } from "../schema";
import { itemIcon } from "../iconWords";
import { cardsOf, choicesOf, safeUrl } from "../play/state";
import { drawBlock, drawCard, drawCover, onColor, text, type TextBlock } from "./draw";
import type { Env } from "./env";
import { drawIcon } from "./icons";
import { burst, iconTile, plain, tint } from "./layoutsModern";
import { TAU, alpha, around, clamp, ease, faded, lerp, mix, roundRect, span } from "./math";
import { arrivals, digits, headline, isTall, isWide, readable, stack, subtitle, touch, uniform, visual } from "./parts";

/** Scene types made to be touched. In a plain video each one plays itself. */

const solidOf = (c: string, spare: string) => (c.startsWith("#") ? c : spare);

/* --------------------------------------------------------------- choice */

/** Big doors to choose from. In an interactive video every door can lead to its own scene. */
function choice(env: Env): void {
  const { ctx, theme, scene, box, lt, dur } = env;
  const pal = theme.palette;
  const items = choicesOf(scene);
  if (!items.length) return plain(env);
  const n = items.length;
  const tall = isTall(env);
  const pick = env.play?.picks[scene.id];
  const since = pick && env.play ? env.play.clock - pick.at : -1;
  const cols = tall ? (n > 3 ? 2 : 1) : isWide(env) ? n : 2;
  const rows = Math.ceil(n / cols);
  const row = tall && cols === 1;
  const gap = 28;
  const head = headline(env, { max: tall ? 132 : 92, h: box.h * 0.32, lines: 3 });
  const cw = Math.min((box.w - gap * (cols - 1)) / cols, 560 + (row ? 600 : 0));
  const room = box.h - (head?.h ?? 0) - 70;
  const rh = clamp((room - gap * (rows - 1)) / rows, 120, row ? 240 : 400);
  const wide = cols * cw + (cols - 1) * gap;
  const badge = row ? rh * 0.56 : Math.min(cw * 0.34, rh * 0.42);
  const blocks = uniform(env, items, row ? cw - badge - 200 : cw - 56, row ? rh - 40 : rh - badge - 84, tall ? 64 : 52, theme.type.display, 2);
  const at = arrivals(env, items, (i) => 0.5 + i * 0.16);
  const settled = Math.max(...at) + 0.7;
  stack(env, [
    head,
    {
      h: rows * rh + (rows - 1) * gap,
      gap: 64,
      draw: (y0) =>
        items.forEach((label, i) => {
          const p = span(lt, at[i], 0.7);
          if (p <= 0) return;
          const e = ease.spring(p);
          const x = box.x + (box.w - wide) / 2 + (i % cols) * (cw + gap);
          const y = y0 + Math.floor(i / cols) * (rh + gap);
          // While nobody has chosen, the doors take turns leaning forward.
          const turn = (env.t * 0.9) % n;
          const lean = lt > settled && !pick ? Math.max(0, 1 - Math.abs(turn - i - 0.5) * 2.2) : 0;
          const mine = pick?.index === i;
          const gone = pick && !mine ? span(since, 0, 0.35) : 0;
          const s = (0.6 + 0.4 * e) * (1 + 0.03 * lean) * (mine ? 1 + 0.08 * ease.spring(span(since, 0, 0.6)) : 1 - 0.08 * gone);
          if (p >= 1 && !pick) touch(env, "pick", i, label, x, y, cw, rh);
          faded(ctx, clamp(p * 4) * (1 - 0.75 * gone), () =>
            around(ctx, x + cw / 2, y + rh / 2, s, (1 - e) * (i % 2 ? 0.1 : -0.1), () => {
              const fill = mine ? pal.accent : undefined;
              drawCard(env, x, y, cw, rh, { fill, emphasis: lean > 0.5 || mine });
              const ink = fill ? onColor(fill) : pal.cardText;
              const icon = itemIcon(scene.itemIcons, items, i);
              const bx = row ? x + (rh - badge) / 2 : x + (cw - badge) / 2;
              const by = row ? y + (rh - badge) / 2 : y + 34;
              iconTile(env, icon, bx, by, badge, mine ? ink : tint(env, i), span(lt, at[i] + 0.25, 0.5));
              if (row) {
                drawBlock(env, blocks[i], x + rh + 4, y + (rh - blocks[i].h) / 2, { color: ink, motion: "none", plain: true });
                drawIcon(ctx, mine ? "check" : "arrow-right", x + cw - 66 + lean * 12, y + rh / 2, 54, { color: mine ? ink : readable(env, pal.accent), stroke: 2.8 });
              } else drawBlock(env, { ...blocks[i], w: cw - 56 }, x + 28, by + badge + (y + rh - by - badge - blocks[i].h) / 2 - 4, { align: "center", color: ink, motion: "none", plain: true });
            }),
          );
        }),
    },
  ]);
  void dur;
}

/* ----------------------------------------------------------- flip cards */

/** Cards with a question on the front and the answer on the back. */
function flipCards(env: Env): void {
  const { ctx, theme, scene, box, lt, dur } = env;
  const pal = theme.palette;
  const cards = cardsOf(scene);
  if (!cards.length) return plain(env);
  const n = cards.length;
  const tall = isTall(env);
  const cols = isWide(env) ? n : n === 1 ? 1 : tall && n === 3 ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const gap = 30;
  const head = headline(env, { max: tall ? 118 : 84, h: box.h * 0.26, lines: 2 });
  const cw = Math.min((box.w - gap * (cols - 1)) / cols, cols === 1 ? 900 : 520);
  const rh = clamp((box.h - (head?.h ?? 0) - 60 - gap * (rows - 1)) / rows, 170, cols === 1 ? 300 : 430);
  const wide = cols * cw + (cols - 1) * gap;
  const pad = 34;
  const fronts = uniform(env, cards.map((c) => c.front), cw - pad * 2, rh - pad * 2 - 74, tall ? 58 : 48, theme.type.display, 3);
  const backs = uniform(env, cards.map((c) => c.back || c.front), cw - pad * 2, rh - pad * 2, tall ? 56 : 44, theme.type.body, 5);
  // In a plain video the cards turn by themselves: when the voice reads the back, or one after another.
  const first = 0.35 + n * 0.14 + 0.8;
  const turnAt = arrivals(env, cards.map((c) => c.back || c.front), (i) => first + (i * Math.max(0.5, dur - first - 1.2)) / n);
  const flips = env.play?.flips[scene.id] ?? {};
  const color = solidOf(pal.accent, "#e2f46c");
  stack(env, [
    head,
    {
      h: rows * rh + (rows - 1) * gap,
      gap: 56,
      draw: (y0) =>
        cards.forEach((c, i) => {
          const p = span(lt, 0.35 + i * 0.14, 0.7);
          if (p <= 0) return;
          const last = i === n - 1 && n % cols === 1 && cols > 1;
          const x = box.x + (box.w - wide) / 2 + (last ? (wide - cw) / 2 : (i % cols) * (cw + gap));
          const y = y0 + Math.floor(i / cols) * (rh + gap);
          let q: number;
          if (env.play) {
            const f = flips[i] ?? 0;
            const k = f ? ease.inOutCubic(span(env.play.clock, Math.abs(f), 0.55)) : 0;
            q = f >= 0 ? k : 1 - k;
          } else q = c.back ? ease.inOutCubic(span(lt, Math.max(first * 0.6, turnAt[i]), 0.6)) : 0;
          const angle = q * Math.PI;
          const back = q > 0.5;
          const sx = Math.max(0.02, Math.abs(Math.cos(angle)));
          const lift = Math.sin(angle);
          if (p >= 1) touch(env, "flip", i, back ? c.back || c.front : c.front, x, y, cw, rh);
          const idle = !back && lt > 1.4 ? Math.sin(env.t * 1.7 + i * 1.4) * 0.012 : 0;
          faded(ctx, clamp(p * 4), () =>
            around(ctx, x + cw / 2, y + rh / 2 + (1 - ease.outBack(p)) * 160 - lift * 26, 1 + lift * 0.06, idle, () => {
              const mx = x + cw / 2;
              const my = y + rh / 2;
              ctx.translate(mx, my);
              // Narrow in the middle of the turn, and slightly slanted, as a card in space would be.
              ctx.transform(sx, lift * 0.07 * (back ? -1 : 1), 0, 1, 0, 0);
              ctx.translate(-mx, -my);
              const fill = back ? mix(color, "#000000", lift * 0.22) : undefined;
              drawCard(env, x, y, cw, rh, { fill, emphasis: back });
              if (back) drawBlock(env, { ...backs[i], w: cw - pad * 2 }, x + pad, y + (rh - backs[i].h) / 2, { align: "center", color: onColor(color), motion: "none" });
              else {
                const badge = 62;
                iconTile(env, itemIcon(scene.itemIcons, scene.items, i), x + pad, y + pad, badge, tint(env, i));
                drawIcon(ctx, "refresh-cw", x + cw - pad - 20, y + pad + 20, 40, { color: alpha(solidOf(pal.cardMuted, "#888888"), 0.85), stroke: 2.4 });
                drawBlock(env, fronts[i], x + pad, y + rh - pad - fronts[i].h, { color: pal.cardText, motion: "none", plain: true });
              }
            }),
          );
        }),
    },
  ]);
}

/* --------------------------------------------------------- before, after */

/** Two pictures, or two short lists, with a line between them that can be dragged. */
function beforeAfter(env: Env): void {
  const { ctx, theme, scene, box, lt, dur, images, bn } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const c = scene.comparison ?? { leftTitle: bn ? "আগে" : "Before", leftItems: [], rightTitle: bn ? "পরে" : "After", rightItems: [] };
  const one = scene.imageId ? images.get(scene.imageId) : undefined;
  const two = scene.image2Id ? images.get(scene.image2Id) : undefined;
  const head = headline(env, { max: tall ? 118 : 80, h: box.h * 0.24, lines: 2 });
  const w = Math.min(box.w, isWide(env) ? 1320 : 1000);
  const h = clamp(box.h - (head?.h ?? 0) - 60, 260, tall ? 920 : 720);
  const x = box.x + (box.w - w) / 2;
  const r = Math.min(theme.chrome.radius, 48);
  const old = solidOf(pal.card, theme.mode === "dark" ? "#20262e" : "#ffffff");
  const fresh = solidOf(pal.accent, "#e2f46c");
  const sides = [
    { title: c.leftTitle, items: c.leftItems, img: one, fill: mix(old, theme.mode === "dark" ? "#000000" : "#7b8088", 0.3), icon: "x", at: 0 },
    { title: c.rightTitle, items: c.rightItems, img: two, fill: fresh, icon: "check", at: 1 },
  ];
  // Left alone, the line sweeps to one side, then the other, and rests in the middle.
  const auto = () => {
    const k = clamp((lt - 1) / Math.max(1.6, dur - 2));
    const keys: [number, number][] = [[0, 0.5], [0.3, 0.86], [0.7, 0.14], [1, 0.5]];
    const i = Math.max(0, keys.findIndex((_, j) => k <= keys[j + 1]?.[0]));
    const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
    return lerp(a[1], b[1], ease.inOutCubic(clamp((k - a[0]) / Math.max(0.001, b[0] - a[0]))));
  };
  const held = env.play?.slides[scene.id];
  const cut = held ?? (env.play ? 0.5 + Math.sin(env.t * 1.1) * 0.12 * clamp(lt - 1) : auto());
  stack(env, [
    head,
    {
      h,
      gap: 52,
      draw: (y) => {
        const p = ease.outExpo(span(lt, 0.3, 0.9));
        if (p <= 0) return;
        faded(ctx, p, () =>
          around(ctx, x + w / 2, y + h / 2, 0.9 + 0.1 * p, 0, () => {
            drawCard(env, x - 10, y - 10, w + 20, h + 20, { radius: r + 8 });
            const lx = x + w * cut;
            sides.forEach((s, i) => {
              ctx.save();
              roundRect(ctx, x, y, w, h, r);
              ctx.clip();
              ctx.beginPath();
              ctx.rect(i ? lx : x, y, i ? x + w - lx : lx - x, h);
              ctx.clip();
              if (s.img) drawCover(ctx, s.img, { x, y, w, h }, 1.03);
              else {
                ctx.fillStyle = s.fill;
                ctx.fillRect(x, y, w, h);
                const ink = onColor(s.fill);
                const half = w * 0.5 - 76;
                const tx = i ? x + w * 0.5 + 46 : x + 30;
                const title = text(env, s.title, theme.type.display, { maxWidth: half, maxHeight: h * 0.3, max: tall ? 78 : 66, min: 30, maxLines: 2 });
                const lines = uniform(env, s.items.slice(0, 4), half - 62, h * 0.18, tall ? 42 : 36);
                const total = title.h + lines.reduce((m, b) => m + b.h + 26, lines.length ? 18 : 0);
                let ty = y + (h - total) / 2;
                drawBlock(env, title, tx, ty, { color: ink, motion: "none", plain: true });
                ty += title.h + 18;
                lines.forEach((b) => {
                  drawIcon(ctx, s.icon, tx + 20, ty + 13 + b.layout.lineHeight / 2, 38, { color: ink, stroke: 3 });
                  drawBlock(env, b, tx + 62, ty + 13, { color: ink, motion: "none" });
                  ty += b.h + 26;
                });
              }
              // Over a picture, the title becomes a tag in the corner.
              if (s.img && s.title) {
                const t = text(env, s.title, theme.type.body, { maxWidth: w * 0.42, maxHeight: 60, max: 40, min: 22, maxLines: 1 });
                const tw = t.layout.width + 48;
                const gx = i ? x + w - tw - 26 : x + 26;
                roundRect(ctx, gx, y + 26, tw, t.h + 26, theme.chrome.radius < 8 ? 4 : 40);
                ctx.fillStyle = i ? fresh : "rgba(12,16,20,0.82)";
                ctx.fill();
                drawBlock(env, t, gx + 24, y + 39, { color: i ? onColor(fresh) : "#ffffff", motion: "none" });
              }
              ctx.restore();
            });
            ctx.fillStyle = "#ffffff";
            ctx.shadowColor = "rgba(0,0,0,0.45)";
            ctx.shadowBlur = 18;
            ctx.fillRect(lx - 4, y, 8, h);
            const g = held === undefined ? 44 + Math.sin(env.t * 4) * 3 : 44;
            ctx.beginPath();
            ctx.arc(lx, y + h / 2, g, 0, TAU);
            ctx.fill();
            ctx.shadowColor = "transparent";
            drawIcon(ctx, "chevrons-left-right", lx, y + h / 2, 50, { color: "#101418", stroke: 2.4 });
            if (p >= 0.99) touch(env, "slide", 0, bn ? "আগে ও পরে তুলনা করুন" : "Compare before and after", x, y, w, h);
          }),
        );
      },
    },
  ]);
}

/* ------------------------------------------------------------ countdown */

/** Counts down to nothing, then the title bursts in. */
function countdown(env: Env): void {
  const { ctx, theme, scene, box, lt, dur } = env;
  const pal = theme.palette;
  const from = Math.round(Number((scene.stat?.value ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d]/g, "")) || 3);
  const n = clamp(from, 1, 60);
  const tail = Math.min(2.2, dur * 0.4);
  const step = Math.min(1, (dur - 0.2 - tail) / n);
  const now = Math.floor((lt - 0.2) / step);
  const cx = box.x + box.w / 2;
  if (now >= n) {
    const since = lt - 0.2 - n * step;
    const late = { ...env, lt: since };
    stack(late, [visual(late, isTall(env) ? 220 : 150), headline(late, { max: isTall(env) ? 200 : 170, delay: 0 }), subtitle(late, { delay: 0.35 })]);
    burst(env, cx, box.y + box.h * 0.42, since, 60, 1.3);
    return;
  }
  const named = !!scene.subtitle.trim();
  const R = Math.min(box.w, box.h) * (isTall(env) ? 0.4 : named ? 0.34 : 0.42);
  const cy = box.y + box.h * (named && !isTall(env) ? 0.58 : 0.5);
  const local = Math.max(0, lt - 0.2 - Math.max(0, now) * step);
  const beat = Math.exp(-local * 5);
  const shown = Math.max(1, n - Math.max(0, now));
  const open = ease.outBack(span(lt, 0, 0.6));
  around(ctx, cx, cy, open * (1 + 0.05 * beat), 0, () => {
    ctx.lineCap = "round";
    ctx.lineWidth = 26;
    ctx.strokeStyle = alpha(solidOf(pal.text, "#ffffff"), 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
    // The ring runs out with the numbers.
    ctx.strokeStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, R, -TAU / 4, -TAU / 4 + TAU * Math.max(0.001, 1 - clamp((lt - 0.2) / (n * step))));
    ctx.stroke();
    for (let i = 0; i < n && n <= 24; i++) {
      const a = -TAU / 4 + (i / n) * TAU;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (R + 46), cy + Math.sin(a) * (R + 46), 7, 0, TAU);
      ctx.fillStyle = i < shown ? pal.accent2 : alpha(solidOf(pal.text, "#ffffff"), 0.2);
      ctx.fill();
    }
    ctx.strokeStyle = alpha(solidOf(pal.accent, "#ffffff"), 0.7 * beat);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 120 * (1 - beat), 0, TAU);
    ctx.stroke();
  });
  const b: TextBlock = text(env, digits(env, shown), theme.type.display, { maxWidth: R * 1.5, maxHeight: R * 1.35, max: R * 1.3, min: 80, maxLines: 1 });
  drawBlock({ ...env, lt: local }, b, cx - b.w / 2, cy - b.h / 2, { align: "center", motion: "title", delay: -0.12 });
  if (named) {
    const s = text(env, scene.subtitle, theme.type.body, { maxWidth: box.w, maxHeight: 130, max: 54, min: 28, maxLines: 2 });
    drawBlock(env, s, box.x + (box.w - s.w) / 2, Math.max(box.y - 30, cy - R - 84 - s.h), { align: "center", color: pal.muted, delay: 0.2 });
  }
}

/* ----------------------------------------------------------- price card */

/** One offer: name, price, what is included and a button. */
function priceCard(env: Env): void {
  const { ctx, theme, scene, box, lt, bn } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const flat = !tall && box.w > box.h * 1.1;
  const w = Math.min(box.w, flat ? 1240 : 860);
  const pad = flat ? 54 : 58;
  const inner = flat ? (w - pad * 3) / 2 : w - pad * 2;
  const items = scene.items.filter(Boolean).slice(0, 5);
  const name = text(env, scene.headline, theme.type.display, { maxWidth: inner, maxHeight: 150, max: 62, min: 28, maxLines: 2 });
  const price = text(env, scene.stat?.value || (bn ? "ফ্রি" : "Free"), theme.type.display, { maxWidth: inner, maxHeight: 220, max: tall ? 190 : 150, min: 60, maxLines: 1 });
  const was = scene.attribution ? text(env, scene.attribution, theme.type.body, { maxWidth: inner, maxHeight: 60, max: 48, min: 24, maxLines: 1 }) : null;
  const per = scene.stat?.label ? text(env, scene.stat.label, theme.type.body, { maxWidth: inner, maxHeight: 60, max: 38, min: 22, maxLines: 1 }) : null;
  const button = text(env, scene.button || (bn ? "এখনই নিন" : "Get it now"), theme.type.display, { maxWidth: inner - 80, maxHeight: 80, max: 50, min: 26, maxLines: 1 });
  const bh = button.h + 52;
  const rowMax = flat ? box.h - pad * 2 : box.h - pad * 2 - name.h - price.h - bh - 120 - (was ? was.h : 0) - (per ? per.h : 0);
  const lines = items.length ? uniform(env, items, inner - 70, clamp(rowMax / items.length - 22, 34, 120), tall ? 44 : 38, theme.type.body, 2) : [];
  const list = lines.reduce((n, b) => n + b.h + 22, 0);
  const left = name.h + 26 + (was ? was.h : 0) + price.h + (per ? per.h + 4 : 0) + (flat ? 34 + bh : 0);
  const h = Math.min(box.h, flat ? Math.max(left, list) + pad * 2 : left + 34 + list + 24 + bh + pad * 2);
  const x = box.x + (box.w - w) / 2;
  const y = box.y + (box.h - h) * (tall ? 0.47 : 0.5);
  const at = arrivals(env, items, (i) => 0.9 + i * 0.16);
  const accent = readable(env, pal.accent);
  const enter = ease.spring(span(lt, 0.05, 0.9));
  const url = safeUrl(scene.url);
  around(ctx, x + w / 2, y + h / 2, 0.72 + 0.28 * enter, (1 - enter) * -0.07, () =>
    faded(ctx, clamp(lt * 5), () => {
      drawCard(env, x, y, w, h, { emphasis: true });
      let ty = y + pad;
      const lx = x + pad;
      const side = flat ? "left" : "center";
      const put = (b: TextBlock, color: string, delay: number, gap = 0) => {
        drawBlock(env, { ...b, w: inner }, lx, ty, { align: side, color, delay, plain: true });
        ty += b.h + gap;
      };
      put(name, pal.cardText, 0.2, 26);
      if (was) {
        const top = ty;
        put(was, solidOf(pal.cardMuted, pal.cardText), 0.35);
        const q = ease.outCubic(span(lt, 0.85, 0.35));
        const sx = flat ? lx : lx + (inner - was.layout.width) / 2;
        if (q > 0) {
          ctx.strokeStyle = "#e5484d";
          ctx.lineWidth = 6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sx - 8, top + was.h * 0.56);
          ctx.lineTo(sx - 8 + (was.layout.width + 16) * q, top + was.h * 0.46);
          ctx.stroke();
        }
      }
      const pop = ease.spring(span(lt, 0.55, 0.8));
      around(ctx, flat ? lx + price.layout.width / 2 : x + w / 2, ty + price.h / 2, Math.max(0.01, pop), 0, () => drawBlock(env, { ...price, w: inner }, lx, ty, { align: side, color: accent, motion: "none", plain: true }));
      ty += price.h;
      if (per) put(per, solidOf(pal.cardMuted, pal.cardText), 0.8, 4);
      let ly = flat ? y + (h - list) / 2 : ty + 34;
      const rx = flat ? x + pad * 2 + inner : lx;
      lines.forEach((b, i) => {
        const p = span(lt, at[i], 0.5);
        faded(ctx, clamp(p * 2), () => {
          ctx.translate((1 - ease.outExpo(p)) * 60, 0);
          const my = ly + b.layout.lineHeight / 2;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(rx + 24, my, 23, 0, TAU);
          ctx.fill();
          drawIcon(ctx, "check", rx + 24, my, 30, { color: onColor(pal.accent), stroke: 3.4, draw: span(lt, at[i] + 0.15, 0.3) });
          drawBlock(env, b, rx + 70, ly, { color: pal.cardText, motion: "none" });
        });
        ly += b.h + 22;
      });
      const by = flat ? ty + 34 : y + h - pad - bh;
      const q = ease.spring(span(lt, 1, 0.8));
      const beat = lt > 2 ? 1 + 0.02 * Math.sin((env.t - 2) * 4) : 1;
      around(ctx, lx + inner / 2, by + bh / 2, Math.max(0.01, q * beat), 0, () => {
        roundRect(ctx, lx, by, inner, bh, theme.chrome.radius < 8 ? theme.chrome.radius : bh / 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();
        // A strip of light crosses the button now and then.
        const shine = ((env.t * 0.45) % 1) * 1.8 - 0.4;
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "rgba(255,255,255,0.32)";
        ctx.beginPath();
        ctx.moveTo(lx + inner * shine, by);
        ctx.lineTo(lx + inner * (shine + 0.12), by);
        ctx.lineTo(lx + inner * (shine + 0.04), by + bh);
        ctx.lineTo(lx + inner * (shine - 0.08), by + bh);
        ctx.fill();
        ctx.restore();
        drawBlock(env, { ...button, w: inner }, lx, by + (bh - button.h) / 2, { align: "center", color: onColor(pal.accent), motion: "none", plain: true });
      });
      if (url && lt > 1.4) touch(env, "link", 0, scene.button || (bn ? "এখনই নিন" : "Get it now"), lx, by, inner, bh);
    }),
  );
}

export const PLAY_LAYOUTS = {
  choice,
  "flip-cards": flipCards,
  "before-after": beforeAfter,
  countdown,
  "price-card": priceCard,
} satisfies Partial<Record<LayoutKind, (env: Env) => void>>;
