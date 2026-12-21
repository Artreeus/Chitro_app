import type { LayoutKind } from "../schema";
import { trail } from "./cues";
import { drawBlock, drawCard, onColor, text, type BlockOptions, type TextBlock } from "./draw";
import type { Env } from "./env";
import { drawIcon } from "./icons";
import { MODERN_LAYOUTS } from "./layoutsModern";
import { PLAY_LAYOUTS } from "./layoutsPlay";
import { SPACE_LAYOUTS } from "./layoutsSpace";
import { safeUrl } from "../play/state";
import { TAU, alpha, around, clamp, ease, faded, lerp, roundRect, span } from "./math";
import { alignOf, arrivals, cardOf, digits, headline, isTall, isWide, itemDelay, readable, stack, subtitle, touch, uniform, visual } from "./parts";
import { countUp, graphemes, hasBengali, measure } from "./text";

function heroTitle(env: Env): void {
  const { box } = env;
  if (isWide(env) && alignOf(env) === "left") {
    const art = 380;
    const w = box.w - art - 130;
    stack(env, [headline(env, { max: 168, w, h: box.h * 0.68 }), subtitle(env, { w, max: 48 })]);
    const v = visual(env, art, { cx: box.x + box.w - art / 2 - 20, delay: 0.2, w: art + 90 });
    v?.draw(box.y + (box.h - v.h) / 2);
    return;
  }
  stack(env, [
    visual(env, isTall(env) ? 236 : 168),
    { ...(headline(env, { max: isTall(env) ? 172 : 142, delay: 0.18 }) ?? { h: 0, draw: () => {} }), gap: isTall(env) ? 62 : 38 },
    subtitle(env, { max: isTall(env) ? 54 : 46 }),
  ]);
}

function bigStat(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const value = scene.stat?.value || /[\d০-৯][\d০-৯,.]*\s*[%+xkKmM]?/.exec(scene.headline)?.[0] || "1";
  const label = scene.stat?.label && scene.stat.label !== scene.headline ? scene.stat.label : "";
  const spec = { ...theme.type.display, tracking: Math.min(0, theme.type.display.tracking - 0.015) };
  const big = text(env, value.replace(/\s+/g, "\u00a0"), spec, { maxWidth: box.w, maxHeight: box.h * 0.44, max: isTall(env) ? 430 : 360, min: 90, maxLines: 1 });
  const p = ease.outExpo(span(lt, 0.12, 1.5));
  const shown = countUp(value, p);
  const align = alignOf(env);
  const pctText = /([\d০-৯.]+)\s*%/.exec(value)?.[1]?.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const pct = pctText !== undefined ? clamp(Number(pctText) / 100) : null;
  stack(env, [
    isTall(env) ? visual(env, 156) : null,
    {
      h: big.h * 0.94,
      gap: 26,
      draw: (y) => {
        const now: TextBlock = shown === value ? big : { ...big, raw: shown, layout: { ...big.layout, lines: [{ width: 0, tokens: [] }] } };
        if (shown !== value) {
          const w = measure(ctx, shown, spec, big.size);
          now.layout.lines = [{ width: w, tokens: [{ text: shown, x: 0, w, line: 0, index: 0 }] }];
        }
        const s = 0.8 + 0.2 * ease.spring(span(lt, 0.05, 0.8));
        faded(ctx, clamp(span(lt, 0.05, 0.25)), () =>
          around(ctx, align === "left" ? box.x : box.x + box.w / 2, y + big.h / 2, s, 0, () => {
            const plain = theme.type.effect === "chrome" || theme.type.effect === "outline";
            // "title" motion paints with the theme's effect; the count itself is the animation.
            const hold = { ...env, lt: 99 };
            drawBlock(hold, now, box.x, y, { align, color: pal.accent, motion: "title", plain: !plain && theme.type.effect === "pixel-shadow" });
          }),
        );
      },
    },
    pct !== null
      ? {
          h: 24,
          gap: 30,
          draw: (y) => {
            const w = Math.min(box.w, 860);
            const x = align === "left" ? box.x : box.x + (box.w - w) / 2;
            const r = theme.chrome.radius ? 12 : 0;
            faded(ctx, span(lt, 0.2, 0.4), () => {
              roundRect(ctx, x, y, w, 24, r);
              ctx.fillStyle = alpha(pal.text, 0.16);
              ctx.fill();
              const fw = w * pct * ease.outExpo(span(lt, 0.3, 1.5));
              if (fw > 2) {
                roundRect(ctx, x, y, fw, 24, r);
                ctx.fillStyle = pal.accent;
                ctx.fill();
              }
            });
          },
        }
      : null,
    { ...(headline(env, { max: isTall(env) ? 92 : 78, h: box.h * 0.3, delay: 0.45 }) ?? { h: 0, draw: () => {} }), gap: 40 },
    label ? subtitle(env, { raw: label, max: 44, delay: 0.75, gap: 24 }) : null,
    subtitle(env, { max: 40, delay: 0.85, gap: 20 }),
  ]);
}

function bulletList(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const items = (scene.items.length ? scene.items : [scene.subtitle, scene.highlight].filter(Boolean)).slice(0, 5);
  const head = headline(env, { max: isTall(env) ? 124 : 92, h: box.h * 0.27, lines: 3 });
  const at = arrivals(env, items);
  const cols = isWide(env) && items.length > 3 ? 2 : 1;
  const rows = Math.ceil(items.length / cols);
  const gap = isTall(env) ? 26 : 20;
  const cw = (box.w - (cols - 1) * gap) / cols;
  const room = box.h - (head?.h ?? 0) - 56;
  const rh = clamp((room - gap * (rows - 1)) / Math.max(1, rows), 76, isTall(env) ? 188 : 142);
  const mark = Math.min(rh * 0.52, 78);
  const blocks = uniform(env, items, cw - mark - 92, rh - 24, isTall(env) ? 60 : 48, theme.type.body, 2);
  stack(env, [
    head,
    {
      h: rows * rh + (rows - 1) * gap,
      gap: 52,
      draw: (y0) =>
        items.forEach((_, i) => {
          const d = at[i];
          const p = span(lt, d, 0.6);
          if (p <= 0) return;
          const x = box.x + (i % cols) * (cw + gap);
          const y = y0 + Math.floor(i / cols) * (rh + gap);
          const e = theme.motion.preset === "step" ? Math.floor(p * 5) / 5 : ease.outExpo(p);
          faded(ctx, clamp(p * 3), () => {
            ctx.translate((1 - e) * -80, 0);
            drawCard(env, x, y, cw, rh, { radius: Math.min(theme.chrome.radius, 34) });
            const mx = x + 34 + mark / 2;
            const my = y + rh / 2;
            around(ctx, mx, my, ease.spring(span(lt, d + 0.15, 0.6)), 0, () => {
              ctx.fillStyle = theme.palette.accent;
              if (theme.chrome.radius < 8) ctx.fillRect(mx - mark / 2, my - mark / 2, mark, mark);
              else {
                ctx.beginPath();
                ctx.arc(mx, my, mark / 2, 0, TAU);
                ctx.fill();
              }
              drawIcon(ctx, "check", mx, my, mark * 0.62, { color: onColor(theme.palette.accent), stroke: 3, draw: span(lt, d + 0.25, 0.35) });
            });
            const b = blocks[i];
            drawBlock(env, b, x + mark + 62, y + (rh - b.h) / 2, { color: theme.palette.cardText, motion: "none" });
          });
        }),
    },
  ]);
}

function quote(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const align = alignOf(env);
  const markH = isTall(env) ? 150 : 96;
  const head = headline(env, { max: isTall(env) ? 138 : 122, h: box.h * 0.56, delay: 0.15 });
  const by = scene.attribution || scene.subtitle;
  stack(env, [
    {
      h: markH,
      draw: (y) => {
        const p = ease.spring(span(lt, 0, 0.8));
        const x = align === "left" ? box.x + markH * 0.5 : box.x + box.w / 2;
        around(ctx, x, y + markH / 2, p, 0, () => {
          ctx.fillStyle = pal.accent;
          for (const s of [-1, 1]) {
            const qx = x + s * markH * 0.29;
            const qy = y + markH * 0.62;
            const r = markH * 0.22;
            ctx.beginPath();
            ctx.arc(qx, qy, r, 0, TAU);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(qx - r, qy);
            ctx.quadraticCurveTo(qx - r, qy - r * 2.1, qx + r * 0.7, qy - r * 2.4);
            ctx.quadraticCurveTo(qx - r * 0.1, qy - r * 1.4, qx + r * 0.1, qy - r * 0.7);
            ctx.fill();
          }
        });
      },
    },
    head && { ...head, gap: 34 },
    by
      ? {
          h: 60,
          gap: 48,
          draw: (y) => {
            const d = 0.95;
            const b = text(env, by, theme.type.body, { maxWidth: box.w - 130, maxHeight: 60, max: 44, min: 24, maxLines: 1 });
            const total = b.layout.width + 104;
            const x = align === "left" ? box.x : box.x + (box.w - total) / 2;
            ctx.fillStyle = pal.accent;
            ctx.fillRect(x, y + 28, 78 * ease.outExpo(span(lt, d, 0.6)), 5);
            drawBlock(env, b, x + 104, y + 30 - b.h / 2, { color: pal.muted, delay: d + 0.12 });
          },
        }
      : null,
  ]);
}

function comparison(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const c = scene.comparison ?? { leftTitle: scene.headline, leftItems: [], rightTitle: scene.subtitle || scene.highlight || "?", rightItems: [] };
  const head = headline(env, { max: isTall(env) ? 92 : 76, h: box.h * 0.2, lines: 2, align: "center" });
  const tall = isTall(env);
  const top = head ? head.h + 48 : 0;
  const gap = tall ? 44 : 56;
  const pad = 40;
  const pw = tall ? box.w : (box.w - gap) / 2;
  const maxPh = tall ? (Math.min(box.h - top, 1040) - gap) / 2 : Math.min(box.h - top, 640);
  const titles = uniform(env, [c.leftTitle || " ", c.rightTitle || " "], pw - pad * 2, maxPh * 0.3, tall ? 72 : 60, theme.type.display, 2);
  const most = Math.max(c.leftItems.length, c.rightItems.length);
  const all = [...c.leftItems, ...c.rightItems];
  const titleH = Math.max(...titles.map((t) => t.h));
  // Cards hug their content, so one short point does not float in an empty box.
  const rowRoom = most ? Math.min(tall ? 122 : 110, (maxPh - pad * 2 - titleH - 22) / most) : 0;
  const rows = all.length ? uniform(env, all, pw - pad * 2 - 62, rowRoom - 8, tall ? 46 : 40, theme.type.body, 2) : [];
  const ph = Math.min(maxPh, Math.max(tall ? 210 : 260, pad * 2 + titleH + (most ? 22 + most * rowRoom : 0)));
  const room = tall ? ph * 2 + gap : ph;
  stack(env, [
    head,
    {
      h: room,
      gap: 48,
      draw: (y0) => {
        const sides = [
          { x: box.x, y: y0, good: false, d: 0.35 },
          { x: tall ? box.x : box.x + pw + gap, y: tall ? y0 + ph + gap : y0, good: true, d: 0.35 + clamp(env.dur * 0.24, 0.3, 1.4) },
        ];
        sides.forEach((s, i) => {
          const p = span(lt, s.d, 0.7);
          if (p <= 0) return;
          const e = theme.motion.preset === "step" ? Math.floor(p * 5) / 5 : ease.outExpo(p);
          faded(ctx, clamp(p * 3), () => {
            ctx.translate(tall ? 0 : (i ? 1 : -1) * (1 - e) * 120, tall ? (1 - e) * 90 : 0);
            drawCard(env, s.x, s.y, pw, ph, { emphasis: s.good, radius: Math.min(theme.chrome.radius, 40), fill: theme.chrome.card === "comic" ? pal.card : undefined });
            const mine = i ? rows.slice(c.leftItems.length) : rows.slice(0, c.leftItems.length);
            const inner = titleH + (mine.length ? 22 + mine.length * rowRoom : 0);
            let y = s.y + (mine.length ? pad : (ph - inner) / 2);
            drawBlock(env, titles[i], s.x + pad, y, { align: mine.length ? "left" : "center", color: s.good ? readable(env, pal.accent) : pal.cardText, motion: "none" });
            y += titleH + 22;
            mine.forEach((b, k) => {
              const d = s.d + 0.35 + k * 0.16;
              const q = ease.outExpo(span(lt, d, 0.5));
              faded(ctx, q, () => {
                const cy = y + k * rowRoom + rowRoom / 2;
                drawIcon(ctx, s.good ? "circle-check" : "circle-x", s.x + pad + 20, cy, 42, { color: s.good ? readable(env, pal.accent) : pal.cardMuted, stroke: 2.3, draw: q });
                drawBlock(env, b, s.x + pad + 62, cy - b.h / 2, { color: s.good ? pal.cardText : pal.cardMuted, motion: "none" });
              });
            });
          });
        });
        const v = ease.spring(span(lt, sides[1].d + 0.2, 0.7));
        const vx = box.x + box.w / 2;
        const vy = tall ? y0 + ph + gap / 2 : y0 + ph / 2;
        around(ctx, vx, vy, v, 0, () => {
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(vx, vy, 47, 0, TAU);
          ctx.fill();
          ctx.lineWidth = 7;
          ctx.strokeStyle = theme.background.stops[0].color;
          ctx.stroke();
          drawIcon(ctx, tall ? "arrow-down" : "arrow-right", vx, vy, 46, { color: onColor(pal.accent), stroke: 2.8 });
        });
      },
    },
  ]);
}

function questionHook(env: Env): void {
  const { ctx, theme, box, lt, t, W } = env;
  const pal = theme.palette;
  const size = Math.min(box.h * 0.98, isTall(env) ? 1080 : 820);
  const p = ease.spring(span(lt, 0, 1));
  const cx = isWide(env) && alignOf(env) === "left" ? box.x + box.w - size * 0.2 : W / 2;
  faded(ctx, 0.2 * clamp(span(lt, 0, 0.3)), () =>
    around(ctx, cx, box.y + box.h / 2, 0.55 + 0.45 * p, (1 - p) * -0.5 + Math.sin(t * 0.8) * 0.045, () => {
      ctx.font = `800 ${size}px "Inter", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pal.accent;
      ctx.fillText("?", cx, box.y + box.h * 0.53);
    }),
  );
  const card = !!cardOf(env);
  stack(env, [card ? visual(env, 0) : null, headline(env, { max: isTall(env) ? 178 : 150, h: box.h * (card ? 0.4 : 0.72), delay: 0.25 }), subtitle(env, { delay: 0.8 })]);
}

function cta(env: Env): void {
  const { ctx, theme, scene, box, lt, t, project, bn } = env;
  const pal = theme.palette;
  const label = scene.button || (bn ? "ফলো করুন" : "Follow for more");
  const b = text(env, label, { ...theme.type.display, leading: 1.1 }, { maxWidth: Math.min(box.w, 900) - 150, maxHeight: 100, max: isTall(env) ? 68 : 58, min: 30, maxLines: 1 });
  const bw = b.layout.width + 150;
  const bh = b.h + 58;
  const align = alignOf(env);
  const handle = scene.subtitle || project.options.handle;
  const click = 1.55;
  stack(env, [
    isTall(env) || !isWide(env) ? visual(env, isTall(env) ? 200 : 140) : null,
    { ...(headline(env, { max: isTall(env) ? 146 : 122, h: box.h * 0.48, delay: 0.12 }) ?? { h: 0, draw: () => {} }), gap: 50 },
    {
      h: bh,
      gap: 56,
      draw: (y) => {
        const p = ease.spring(span(lt, 0.6, 0.8));
        const x = align === "left" ? box.x : box.x + (box.w - bw) / 2;
        const cx = x + bw / 2;
        const cy = y + bh / 2;
        const press = lt > click ? 1 - 0.09 * Math.exp(-(lt - click) * 7) * Math.cos((lt - click) * 16) : 1;
        const breathe = lt > click + 0.6 ? 1 + 0.018 * Math.sin((t - click) * 4) : 1;
        around(ctx, cx, cy, p * press * breathe, 0, () => {
          const wave = span(lt, click, 0.8);
          if (wave > 0 && wave < 1) {
            ctx.strokeStyle = alpha(pal.accent, 0.8 * (1 - wave));
            ctx.lineWidth = 6;
            roundRect(ctx, x - 44 * wave, y - 44 * wave, bw + 88 * wave, bh + 88 * wave, theme.chrome.radius < 8 ? 0 : bh);
            ctx.stroke();
          }
          if (["comic", "paper", "pixel", "brutal", "cutout"].includes(theme.chrome.card)) drawCard(env, x, y, bw, bh, { fill: pal.accent });
          else {
            const lit = theme.type.highlight === "gradient" || theme.type.effect === "gradient";
            if (lit || theme.type.effect === "glow" || theme.type.effect === "chrome") {
              ctx.shadowColor = pal.accent;
              ctx.shadowBlur = 44;
            }
            roundRect(ctx, x, y, bw, bh, theme.chrome.radius < 8 ? theme.chrome.radius : bh / 2);
            ctx.fillStyle = pal.accent;
            ctx.fill();
            ctx.shadowColor = "transparent";
          }
          drawBlock(env, { ...b, w: bw }, x, cy - b.h / 2, { align: "center", color: onColor(pal.accent), motion: "none", plain: true });
        });
        if (lt > 1.2 && safeUrl(scene.url)) touch(env, "link", 0, label, x, y, bw, bh);
        // A pointer glides in and taps the button
        const mv = ease.inOutCubic(span(lt, 0.95, 0.6));
        faded(ctx, clamp(span(lt, 0.95, 0.2)) * (1 - span(lt, click + 0.9, 0.4)), () => {
          const mx = lerp(cx + bw * 0.62, cx + bw * 0.27, mv);
          const my = lerp(cy + 270, cy + bh * 0.28, mv);
          around(ctx, mx, my, press, 0, () => {
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#101418";
            ctx.lineWidth = 5;
            ctx.lineJoin = "round";
            ctx.beginPath();
            [[0, 0], [0, 66], [16, 51], [28, 78], [41, 72], [29, 46], [51, 46]].forEach(([dx, dy]) => ctx.lineTo(mx + dx, my + dy));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          });
        });
      },
    },
    handle ? subtitle(env, { raw: handle, max: 46, delay: 1.0, gap: 40 }) : null,
  ]);
}

function chatBubble(full: Env): void {
  // On a wide frame the two sides of a chat would drift apart, so it gets a column of its own.
  const col = Math.min(full.box.w, 1240);
  const env = { ...full, box: { ...full.box, x: full.box.x + (full.box.w - col) / 2, w: col } };
  const { ctx, theme, scene, box, lt, t } = env;
  const pal = theme.palette;
  const own = scene.messages.length > 0;
  const msgs = own ? scene.messages : [scene.headline && { from: "them" as const, text: scene.headline }, scene.subtitle && { from: "me" as const, text: scene.subtitle }].filter((m) => !!m);
  const head = own ? headline(env, { max: isTall(env) ? 104 : 78, h: box.h * 0.22, lines: 2 }) : null;
  const room = box.h - (head ? head.h + 52 : 0);
  const av = isTall(env) ? 78 : 62;
  const maxW = Math.min(box.w - av - 30, isTall(env) ? 790 : 900) * 0.96;
  const gap = isTall(env) ? 34 : 22;
  const each = (room - gap * (msgs.length - 1)) / Math.max(1, msgs.length);
  const blocks = uniform(env, msgs.map((m) => m.text), maxW - 72, Math.min(each - 48, 330), isTall(env) ? 58 : 48, theme.type.body, 5);
  const hs = blocks.map((b) => Math.max(b.h + 48, av));
  const at = arrivals(env, msgs.map((m) => m.text), (i) => itemDelay(env, msgs.length, i, 0.3));
  stack(env, [
    head,
    {
      h: hs.reduce((a, b) => a + b, 0) + gap * (msgs.length - 1),
      gap: 52,
      draw: (y0) => {
        let y = y0;
        msgs.forEach((m, i) => {
          const me = m.from === "me";
          const d = at[i];
          const typing = i === 0 ? 0 : 0.45;
          const b = blocks[i];
          const h = hs[i];
          const p = span(lt, d - typing, 0.45);
          const y1 = y;
          y += h + gap;
          if (p <= 0) return;
          const said = lt >= d;
          const bw = said ? b.layout.width + 72 : 138;
          const bh = said ? h : 78;
          const ax = me ? box.x + box.w - av / 2 : box.x + av / 2;
          const bx = me ? box.x + box.w - av - 24 - bw : box.x + av + 24;
          const pop = said ? 0.9 + 0.1 * ease.spring(span(lt, d, 0.6)) : ease.outExpo(p);
          faded(ctx, clamp(p * 3), () => {
            ctx.fillStyle = me ? pal.accent2 : alpha(pal.accent, 0.95);
            ctx.beginPath();
            ctx.arc(ax, y1 + av / 2, av / 2, 0, TAU);
            ctx.fill();
            drawIcon(ctx, me ? "smile" : "user-round", ax, y1 + av / 2, av * 0.56, { color: onColor(me ? pal.accent2 : pal.accent), stroke: 2.2 });
            around(ctx, me ? bx + bw : bx, y1 + bh, pop, 0, () => {
              const special = ["comic", "pixel", "paper", "outline", "neon", "chalk", "flat", "brutal", "cutout"].includes(theme.chrome.card);
              if (special || !me) drawCard(env, bx, y1, bw, bh, { radius: Math.min(38, Math.max(theme.chrome.radius, 6)), fill: me ? pal.accent : undefined });
              else {
                roundRect(ctx, bx, y1, bw, bh, Math.min(38, Math.max(theme.chrome.radius, 6)));
                ctx.fillStyle = pal.accent;
                ctx.fill();
              }
              const ink = me ? onColor(pal.accent) : pal.cardText;
              if (said) drawBlock(env, b, bx + 36, y1 + (bh - b.h) / 2, { color: ink, motion: "none" });
              else
                for (let k = 0; k < 3; k++) {
                  ctx.globalAlpha = 0.45 + 0.5 * Math.max(0, Math.sin(t * 8 - k * 0.9));
                  ctx.fillStyle = ink;
                  ctx.beginPath();
                  ctx.arc(bx + 40 + k * 29, y1 + 39 - 5 * Math.max(0, Math.sin(t * 8 - k * 0.9)), 8.5, 0, TAU);
                  ctx.fill();
                }
            });
          });
        });
      },
    },
  ]);
}

function searchBar(env: Env): void {
  const { ctx, theme, scene, box, lt, dur } = env;
  const pal = theme.palette;
  const query = scene.subtitle || scene.highlight || scene.headline;
  const head = scene.subtitle || scene.highlight ? headline(env, { max: isTall(env) ? 116 : 92, h: box.h * 0.36 }) : null;
  const w = Math.min(box.w, 1240);
  const x = box.x + (box.w - w) / 2;
  const bh = isTall(env) ? 142 : 122;
  const q = text(env, query, theme.type.body, { maxWidth: w - 260, maxHeight: bh - 20, max: isTall(env) ? 50 : 46, min: 24, maxLines: 1 });
  const g = graphemes(query);
  const start = 0.65;
  const typeDur = Math.min(clamp(g.length * 0.06, 0.6, 2.4), dur * 0.5);
  const done = start + typeDur;
  const shown = g.slice(0, Math.floor(span(lt, start, typeDur) * g.length)).join("");
  const items = scene.items.slice(0, isTall(env) ? 4 : 3);
  const rh = isTall(env) ? 104 : 84;
  const drop = items.length ? items.length * rh + 34 : 0;
  stack(env, [
    head,
    {
      h: bh + (drop ? drop + 22 : 0),
      gap: 60,
      draw: (y) => {
        const p = ease.spring(span(lt, 0.25, 0.8));
        faded(ctx, clamp(span(lt, 0.25, 0.25)), () =>
          around(ctx, x + w / 2, y + bh / 2, 0.82 + 0.18 * p, 0, () => {
            const r = theme.chrome.radius < 8 ? theme.chrome.radius : bh / 2;
            drawCard(env, x, y, w, bh, { radius: r, emphasis: lt > done });
            drawIcon(ctx, "search", x + 74, y + bh / 2, 58, { color: pal.cardText, stroke: 2.3 });
            const size = bh - 34;
            const bx = x + w - size - 17;
            const press = lt > done ? 1 - 0.14 * Math.exp(-(lt - done) * 8) * Math.cos((lt - done) * 18) : 1;
            around(ctx, bx + size / 2, y + bh / 2, press, 0, () => {
              ctx.fillStyle = pal.accent;
              roundRect(ctx, bx, y + 17, size, size, theme.chrome.radius < 8 ? 0 : size / 2);
              ctx.fill();
              drawIcon(ctx, "arrow-right", bx + size / 2, y + bh / 2, size * 0.5, { color: onColor(pal.accent), stroke: 2.6 });
            });
            const tb: TextBlock = { ...q, raw: shown, layout: { ...q.layout, lines: [{ width: 0, tokens: shown ? [{ text: shown, x: 0, w: 0, line: 0, index: 0 }] : [] }] } };
            drawBlock(env, tb, x + 128, y + (bh - q.h) / 2, { color: pal.cardText, motion: "none" });
            if (lt < done + 0.3 || Math.floor(lt * 2) % 2 === 0) {
              const cw = shown ? measure(ctx, shown, theme.type.body, q.size) : 0;
              ctx.fillStyle = pal.accent;
              ctx.fillRect(x + 134 + cw, y + bh * 0.27, 5, bh * 0.46);
            }
          }),
        );
        if (!drop) return;
        const o = ease.outExpo(span(lt, done + 0.15, 0.6));
        if (o <= 0) return;
        const dy = y + bh + 22;
        const blocks = uniform(env, items, w - 190, rh - 14, isTall(env) ? 42 : 36, theme.type.body, 1);
        faded(ctx, o, () => {
          drawCard(env, x, dy, w, drop * (0.6 + 0.4 * o), { radius: Math.min(44, theme.chrome.radius) });
          items.forEach((_, i) => {
            const e = ease.outExpo(span(lt, done + 0.25 + i * 0.12, 0.5));
            faded(ctx, e, () => {
              const ry = dy + 17 + i * rh + rh / 2;
              drawIcon(ctx, "trending-up", x + 74, ry, 38, { color: readable(env, pal.accent), stroke: 2.4 });
              drawBlock(env, blocks[i], x + 128 + (1 - e) * 40, ry - blocks[i].h / 2, { color: pal.cardText, motion: "none" });
              if (i < items.length - 1) {
                ctx.fillStyle = alpha(pal.cardText, 0.12);
                ctx.fillRect(x + 50, ry + rh / 2, w - 100, 2);
              }
            });
          });
        });
      },
    },
  ]);
}

function barChart(env: Env): void {
  const { ctx, theme, scene, box, lt, bn } = env;
  const pal = theme.palette;
  const bars = scene.bars.slice(0, 6);
  if (!bars.length) return bigStat(env);
  const head = headline(env, { max: isTall(env) ? 98 : 78, h: box.h * 0.26, lines: 3 });
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-6);
  const at = arrivals(env, bars.map((b) => b.label), (i) => 0.45 + i * 0.16);
  const top = bars.reduce((m, b, i) => (b.value > bars[m].value ? i : m), 0);
  const room = Math.min(box.h - (head?.h ?? 0) - 60, bars.length * (isTall(env) ? 190 : 140));
  const each = room / bars.length;
  const fmt = (v: number, p: number) => {
    const dec = Number.isInteger(v) ? 0 : Math.min(2, String(v).split(".")[1]?.length ?? 0);
    const s = (v * p).toLocaleString(bn ? "bn-BD" : "en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return s + (scene.unit ? (/^[%°]/.test(scene.unit) ? scene.unit : ` ${scene.unit}`) : "");
  };
  const labels = uniform(env, bars.map((b) => b.label), box.w * 0.62, each * 0.4, isTall(env) ? 42 : 36, theme.type.body, 1);
  stack(env, [
    head,
    {
      h: room,
      gap: 56,
      draw: (y0) =>
        bars.forEach((b, i) => {
          const d = at[i];
          const p = ease.outExpo(span(lt, d, 1.2));
          if (p <= 0) return;
          const y = y0 + i * each;
          const lh = labels[i].h;
          const bh = Math.max(14, Math.min(each - lh - 30, 64));
          const lead = i === top;
          faded(ctx, clamp(p * 2), () => {
            drawBlock(env, labels[i], box.x, y, { color: lead ? pal.text : pal.muted, motion: "none" });
            const vb = text(env, fmt(b.value, 1), theme.type.display, { maxWidth: box.w * 0.36, maxHeight: lh * 1.15, max: labels[i].size * 1.12, min: 20, maxLines: 1 });
            const s = fmt(b.value, p);
            const w = measure(ctx, s, theme.type.display, vb.size);
            const now: TextBlock = { ...vb, raw: s, layout: { ...vb.layout, lines: [{ width: w, tokens: [{ text: s, x: 0, w, line: 0, index: 0 }] }] } };
            drawBlock(env, { ...now, w: box.w * 0.36 }, box.x + box.w * 0.64, y + (lh - vb.h) / 2, { align: "right", color: lead ? readable(env, pal.accent) : pal.text, motion: "none" });
            const r = theme.chrome.radius < 8 ? 0 : bh / 2;
            roundRect(ctx, box.x, y + lh + 8, box.w, bh, r);
            ctx.fillStyle = alpha(pal.text, 0.12);
            ctx.fill();
            const w2 = box.w * (Math.abs(b.value) / max) * p;
            if (w2 > 3) {
              roundRect(ctx, box.x, y + lh + 8, Math.max(w2, r ? bh : 0), bh, r);
              ctx.fillStyle = lead ? pal.accent : alpha(pal.accent, 0.45);
              ctx.fill();
            }
          });
        }),
    },
  ]);
}

function steps(env: Env): void {
  const { ctx, theme, scene, box, lt } = env;
  const pal = theme.palette;
  const items = (scene.items.length ? scene.items : [scene.subtitle].filter(Boolean)).slice(0, 5);
  if (!items.length) return heroTitle(env);
  const head = headline(env, { max: isTall(env) ? 124 : 92, h: box.h * 0.27, lines: 3 });
  const n = items.length;
  const at = arrivals(env, items);
  const num = (i: number, cx: number, cy: number, r: number, d: number) => {
    around(ctx, cx, cy, ease.spring(span(lt, d, 0.65)), 0, () => {
      ctx.fillStyle = pal.accent;
      if (theme.chrome.radius < 8) ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      else {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();
      }
      const b = text(env, digits(env, i + 1), theme.type.display, { maxWidth: r * 2, maxHeight: r * 1.6, max: r * 1.15, min: 18, maxLines: 1 });
      drawBlock(env, b, cx - r, cy - b.h / 2, { align: "center", color: onColor(pal.accent), motion: "none" });
    });
  };
  const track = alpha(pal.text, 0.2);

  if (isWide(env) && n <= 4) {
    const cw = box.w / n;
    const r = 52;
    const h = Math.min(400, box.h - (head?.h ?? 0) - 70);
    const blocks = uniform(env, items, cw - 56, h - r * 2 - 50, 50, theme.type.body, 4);
    stack(env, [
      head,
      {
        h,
        gap: 70,
        draw: (y) => {
          const x0 = box.x + cw / 2;
          const x1 = box.x + box.w - cw / 2;
          ctx.fillStyle = track;
          ctx.fillRect(x0, y + r - 3, x1 - x0, 6);
          const prog = trail(at, lt);
          ctx.fillStyle = pal.accent;
          ctx.fillRect(x0, y + r - 3, (x1 - x0) * prog, 6);
          items.forEach((_, i) => {
            const d = at[i];
            num(i, box.x + cw * (i + 0.5), y + r, r, d);
            drawBlock(env, blocks[i], box.x + cw * i + 28, y + r * 2 + 40, { align: "center", color: pal.text, delay: d + 0.15 });
          });
        },
      },
    ]);
    return;
  }

  const room = Math.min(box.h - (head?.h ?? 0) - 60, n * (isTall(env) ? 200 : 132));
  const each = room / n;
  const r = Math.min(each * 0.32, 50);
  const blocks = uniform(env, items, box.w - r * 2 - 50, each - 24, isTall(env) ? 62 : 48, theme.type.body, 2);
  stack(env, [
    head,
    {
      h: room,
      gap: 60,
      draw: (y) => {
        const cx = box.x + r;
        const y0 = y + each / 2;
        const y1 = y + room - each / 2;
        ctx.fillStyle = track;
        ctx.fillRect(cx - 3, y0, 6, y1 - y0);
        const prog = trail(at, lt);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(cx - 3, y0, 6, (y1 - y0) * prog);
        items.forEach((_, i) => {
          const d = at[i];
          const cy = y + each * (i + 0.5);
          num(i, cx, cy, r, d);
          drawBlock(env, blocks[i], box.x + r * 2 + 44, cy - blocks[i].h / 2, { color: pal.text, delay: d + 0.12 });
        });
      },
    },
  ]);
}

/** The narration itself, one short phrase at a time, landing exactly as each word is spoken. */
function kineticText(env: Env): void {
  const { theme, scene, box, project, t, ctx, bn } = env;
  const words = project.words.filter((w) => w.end > scene.start + 0.02 && w.start < scene.end - 0.02);
  if (!words.length) return heroTitle({ ...env, scene: { ...scene, layout: "hero-title" } });
  const limit = isWide(env) ? 24 : 17;
  const groups: (typeof words)[] = [];
  for (const w of words) {
    const g = groups[groups.length - 1];
    const len = g ? g.reduce((n, x) => n + x.text.length + 1, 0) : 0;
    const prev = g?.[g.length - 1];
    if (!g || g.length >= 4 || len + w.text.length > limit || (prev && (/[.!?।,;:—]$/.test(prev.text) || w.start - prev.end > 0.45))) groups.push([w]);
    else g.push(w);
  }
  let gi = 0;
  for (let i = 0; i < groups.length; i++) if (t >= groups[i][0].start - 0.06) gi = i;
  const g = groups[gi];
  const begin = Math.max(scene.start, g[0].start - 0.06);
  const raw = g.map((w) => w.text).join(" ").replace(/[,;:]$/, "");
  const block = text(env, raw, theme.type.display, { maxWidth: box.w, maxHeight: box.h * 0.8, max: isTall(env) ? 250 : 220, min: 60 });
  const tokens = block.layout.lines.flatMap((l) => l.tokens);
  const y = box.y + (box.h - block.h) * (isTall(env) ? 0.46 : 0.5);
  const local = t - begin;
  const key = scene.highlight.split(/\s+/).filter((k) => k.length > 2);
  around(ctx, box.x + box.w / 2, y + block.h / 2, 1 + Math.min(0.05, local * 0.014), 0, () => {
    tokens.forEach((tk) => {
      const w = g[Math.min(tk.index, g.length - 1)];
      const d = Math.max(0, w.start - 0.05 - begin);
      const line = block.layout.lines[tk.line];
      const lx = alignOf(env) === "left" ? box.x : box.x + (box.w - line.width) / 2;
      const hot = key.some((k) => tk.text.toLowerCase().includes(k.toLowerCase())) || (tokens.length > 1 && tk.index === tokens.length - 1 && gi % 2 === 0);
      const one: TextBlock = { ...block, w: tk.w, layout: { ...block.layout, lines: [{ width: tk.w, tokens: [{ ...tk, x: 0, line: 0, index: 0 }] }] } };
      drawBlock({ ...env, lt: local }, one, lx + tk.x, y + tk.line * block.layout.lineHeight, { color: hot ? theme.palette.accent : undefined, delay: d, motion: "title" });
    });
  });
  void bn;
}

export const LAYOUT_PAINTERS: Record<LayoutKind, (env: Env) => void> = {
  "hero-title": heroTitle,
  "big-stat": bigStat,
  "bullet-list": bulletList,
  quote,
  comparison,
  "question-hook": questionHook,
  cta,
  "chat-bubble": chatBubble,
  "search-bar": searchBar,
  "bar-chart": barChart,
  steps,
  "kinetic-text": kineticText,
  ...MODERN_LAYOUTS,
  ...PLAY_LAYOUTS,
  ...SPACE_LAYOUTS,
};

export { hasBengali };
export type { BlockOptions };
