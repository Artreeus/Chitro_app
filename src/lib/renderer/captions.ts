import type { Word } from "../schema";
import { onColor } from "./draw";
import type { Env } from "./env";
import { alpha, clamp, ease, faded, roundRect, span } from "./math";
import { CAPTION_FONT, baseline, fitText, setFont } from "./text";

export interface CaptionLine {
  start: number;
  end: number;
  words: Word[];
}

const cache = new WeakMap<Word[], Map<string, CaptionLine[]>>();

/** Groups timed words into readable lines, breaking at sentence ends and pauses. */
export function captionLines(words: Word[], maxChars: number, maxWords: number): CaptionLine[] {
  const key = `${maxChars}|${maxWords}`;
  let m = cache.get(words);
  if (!m) cache.set(words, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const out: CaptionLine[] = [];
  const size = (list: Word[]) => list.reduce((n, w) => n + w.text.length + 1, 0);
  const push = (list: Word[]) => list.length && out.push({ start: list[0].start, end: list[list.length - 1].end, words: list });
  // Sentences and pauses come first. Each one is then shared out evenly, so no word is left alone.
  const split = (list: Word[]) => {
    const parts = Math.max(Math.ceil(size(list) / maxChars), Math.ceil(list.length / maxWords));
    // One word cannot be shared out any further, however long it is.
    if (parts <= 1 || list.length === 1) return void push(list);
    let rest = list;
    for (let k = parts; k > 1 && rest.length > 1; k--) {
      const goal = size(rest) / k;
      let n = 0;
      let take = 0;
      while (take < rest.length - 1 && take < maxWords) {
        const w = rest[take].text.length + 1;
        if (take && (n + w / 2 > goal || n + w > maxChars)) break;
        n += w;
        take++;
        if (n > goal * 0.6 && /[,;:—]$/.test(rest[take - 1].text)) break;
      }
      push(rest.slice(0, take));
      rest = rest.slice(take);
    }
    if (size(rest) > maxChars * 1.25 || rest.length > maxWords) split(rest);
    else push(rest);
  };
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    if (!next || /[.!?।]["'”’)]*$/.test(w.text) || next.start - w.end > 0.6) {
      split(cur);
      cur = [];
    }
  });
  // Hold each line until the next one unless there is a real silence.
  out.forEach((l, i) => {
    const next = out[i + 1]?.start ?? Infinity;
    l.end = Math.min(next, l.end + 0.7);
  });
  m.set(key, out);
  return out;
}

export function drawCaptions(env: Env, cy: number): void {
  const { ctx, theme, project, t, W, H } = env;
  const p = theme.palette;
  const style = project.options.captionStyle;
  const tall = H > W;
  const pop = style === "pop";
  const single = style === "word";
  /** Styles with no box behind them carry a dark outline instead. */
  const bare = pop || single || style === "reveal" || style === "glow" || style === "boxed";
  const lines = single ? captionLines(project.words, 14, 1) : captionLines(project.words, pop ? (tall ? 14 : 20) : tall ? (style === "boxed" ? 22 : 26) : W > H ? 46 : 30, pop ? 3 : tall ? 6 : 9);
  const line = lines.find((l) => t >= l.start - 0.04 && t < l.end);
  if (!line) return;
  // A word that stands alone needs no comma or full stop after it.
  const raw = single ? line.words[0].text.replace(/(?<=.)[,.;:।]+$/u, "") : line.words.map((w) => w.text).join(" ");
  const maxW = Math.min(W - 150, W > H ? 1280 : 900);
  const L = fitText(ctx, raw, CAPTION_FONT, { maxWidth: maxW, maxHeight: 220, max: single ? (tall ? 150 : 112) : pop ? (tall ? 104 : 88) : tall ? (bare ? 68 : 62) : bare ? 58 : 52, min: 34, maxLines: 2, spacing: style === "pill" ? 1.5 : style === "boxed" ? 2.5 : pop ? 1.25 : 1 });
  const tokens = L.lines.flatMap((l) => l.tokens);
  const top = cy - L.height / 2;
  const enter = span(t, line.start - 0.04, 0.22);
  if (env.regions) {
    const m = ctx.getTransform();
    env.regions.push({ raw, of: "captions", x: m.a * (W / 2 - L.width / 2) + m.e, y: m.d * top + m.f, w: m.a * L.width, h: m.d * L.height });
  }
  const active = line.words.reduce((a, w, i) => (t >= w.start - 0.03 ? i : a), -1);

  faded(ctx, clamp(enter * 2), () => {
    ctx.translate(0, (1 - ease.outExpo(enter)) * 18);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    if (!bare) {
      const px = 34;
      const py = 16;
      roundRect(ctx, W / 2 - L.width / 2 - px, top - py, L.width + px * 2, L.height + py * 2, theme.chrome.radius < 8 ? 4 : 26);
      ctx.fillStyle = p.captionBg;
      ctx.fill();
    }
    for (const tk of tokens) {
      const lx = W / 2 - L.lines[tk.line].width / 2;
      const x = lx + tk.x;
      const ty = top + tk.line * L.lineHeight;
      const by = ty + baseline(tk.text, CAPTION_FONT, L.size, L.lineHeight);
      const on = tk.index === active;
      const said = tk.index <= active;
      ctx.save();
      if (style === "pill" && on) {
        const s = ease.outExpo(span(t, line.words[tk.index].start - 0.03, 0.2));
        ctx.fillStyle = p.captionActive;
        roundRect(ctx, x - 11, ty + L.lineHeight * 0.04, tk.w + 22, L.lineHeight * 0.92, 14);
        ctx.globalAlpha *= s;
        ctx.fill();
        ctx.globalAlpha /= Math.max(0.001, s);
      }
      const since = t - (line.words[tk.index].start - 0.03);
      if (style === "boxed") {
        // Every word sits on a tile of its own, and the tile being spoken lifts and lights up.
        const lift = on ? ease.outBack(clamp(since / 0.22)) : 0;
        const c = on ? p.captionActive : p.captionBg;
        ctx.translate(0, -7 * lift);
        ctx.globalAlpha *= said ? 1 : 0.62;
        ctx.fillStyle = c;
        roundRect(ctx, x - 13, ty + L.lineHeight * 0.03, tk.w + 26, L.lineHeight * 0.94, theme.chrome.radius < 8 ? 3 : 16);
        ctx.fill();
        setFont(ctx, tk.text, CAPTION_FONT, L.size);
        ctx.fillStyle = on ? onColor(p.captionActive) : p.captionText;
        ctx.fillText(tk.text, x, by);
        ctx.restore();
        continue;
      }
      setFont(ctx, tk.text, CAPTION_FONT, L.size);
      if (style === "glow") {
        const hot = onColor(p.captionActive) === "#ffffff" ? "#ffffff" : p.captionActive;
        ctx.lineJoin = "round";
        ctx.lineWidth = L.size * 0.16;
        ctx.strokeStyle = "rgba(6,8,16,0.86)";
        ctx.strokeText(tk.text, x, by);
        ctx.shadowColor = on ? p.captionActive : alpha(p.captionActive, 0.5);
        ctx.shadowBlur = on ? L.size * 0.75 : L.size * 0.2;
        ctx.fillStyle = on ? hot : "#ffffff";
        ctx.globalAlpha *= said ? 1 : 0.6;
        if (on) ctx.fillText(tk.text, x, by);
        ctx.fillText(tk.text, x, by);
        ctx.restore();
        continue;
      }
      if (pop || single || style === "reveal") {
        const q = clamp(since / (single ? 0.26 : 0.3));
        if (style === "reveal" && since < 0) {
          ctx.restore();
          continue;
        }
        const s = single ? 0.6 + 0.4 * ease.outBack(q) : style === "reveal" ? 1 : on ? 1 + 0.12 * (1 - ease.outExpo(q)) : 1;
        if (style === "reveal") {
          ctx.globalAlpha *= ease.outCubic(q);
          ctx.translate(0, (1 - ease.outExpo(q)) * L.size * 0.55);
        }
        ctx.translate(x + tk.w / 2, by - (single ? L.size * 0.3 : 0));
        ctx.scale(s, s);
        if (single) ctx.rotate((1 - ease.outCubic(q)) * (Math.round(line.start * 10) % 2 ? 0.07 : -0.07));
        ctx.translate(-(x + tk.w / 2), -(by - (single ? L.size * 0.3 : 0)));
        ctx.lineJoin = "round";
        ctx.lineWidth = L.size * 0.2;
        ctx.strokeStyle = "#0b0d10";
        ctx.strokeText(tk.text, x, by);
        ctx.fillStyle = on ? p.captionActive : "#ffffff";
        // A dark active colour would vanish against the black outline.
        if (on && onColor(p.captionActive) === "#ffffff") ctx.fillStyle = "#ffe11a";
      } else if (style === "pill") ctx.fillStyle = on ? onColor(p.captionActive) : p.captionText;
      else if (style === "karaoke") {
        ctx.fillStyle = on ? p.captionActive : p.captionText;
        if (!said) ctx.globalAlpha *= 0.55;
      } else ctx.fillStyle = p.captionText;
      ctx.fillText(tk.text, x, by);
      ctx.restore();
    }
  });
}
