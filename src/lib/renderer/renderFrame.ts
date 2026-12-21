import { withScore, type Play } from "../play/state";
import { cardFits } from "./picture";
import { DIMENSIONS, ENVELOPE_RATE, type Scene, type TransitionKind, type VideoProject } from "../schema";
import { lookFor, withAccent } from "../themes/registry";
import type { ThemeConfig } from "../themes/types";
import { drawBackground, drawForeground, drawParticles, type BgInfo } from "./background";
import { drawCaptions } from "./captions";
import { drawCover } from "./draw";
import { POWER, type Box, type Env, type ImageMap, type Region } from "./env";
import { LAYOUT_PAINTERS } from "./layouts";
import { TAU, alpha, around, clamp, ease, faded, lerp, mix, rnd, roundRect, span, type Ctx } from "./math";
import { highlightTime } from "./cues";
import { CAPTION_FONT, baseline, setFont } from "./text";

export interface RenderOptions {
  images?: ImageMap;
  /** Shows where TikTok, Reels and Shorts draw their own buttons. Editor only, never exported. */
  safeZones?: boolean;
  /** Where the viewer points, from -1 to 1. 3D scenes turn a little towards it. */
  look?: { x: number; y: number };
  /** The viewer's choices, when the video is played instead of watched. */
  play?: Play;
  /** Editor only: filled with the place of every block of words. */
  regions?: Region[];
}

const TRANSITION_TIME: Record<TransitionKind, number> = {
  fade: 0.45, "slide-up": 0.6, "zoom-pop": 0.55, wipe: 0.65, "slide-left": 0.6, iris: 0.7,
  push: 0.6, whip: 0.5, panels: 0.8, liquid: 0.8, split: 0.65, tiles: 0.75, glitch: 0.42, flash: 0.4, cut: 0,
};
const NO_IMAGES: ImageMap = new Map();
/** The opening words are already arriving on frame one, because feeds show that frame before anyone presses play. */
const HEAD_START = 0.62;

export function sceneAt(scenes: Scene[], t: number): number {
  if (!scenes.length) return -1;
  for (let i = scenes.length - 1; i >= 0; i--) if (t >= scenes[i].start) return i;
  return 0;
}

/** Room for scene content once captions, frames and app buttons have taken theirs. */
export function contentBox(project: VideoProject, theme: ThemeConfig, layout?: Scene["layout"]): Box {
  const { w: W, h: H } = DIMENSIONS[project.aspect];
  const cap = project.options.captions && project.words.length > 0 && layout !== "kinetic-text";
  const base =
    project.aspect === "9:16" ? { x: 84, y: 230, r: 84, b: cap ? 610 : 400 }
    : project.aspect === "16:9" ? { x: 150, y: 96, r: 150, b: cap ? 236 : 96 }
    : { x: 80, y: 104, r: 80, b: cap ? 236 : 90 };
  const i = theme.inset;
  const x = base.x + i.left;
  const y = base.y + i.top * (project.aspect === "9:16" ? 1 : 0.62);
  return { x, y, w: W - x - base.r - i.right, h: H - y - base.b - i.bottom * (cap ? 0 : 1) };
}

const captionY = (p: VideoProject) => (p.aspect === "9:16" ? 1448 : p.aspect === "16:9" ? 934 : 934);

/**
 * Draws one finished frame. The picture depends only on its arguments: the same project, theme and
 * time always give the same pixels. The preview and the MP4 exporter both call this function, so
 * what you scrub to is what you export. Coordinates are in full-size pixels; scale the context to
 * draw smaller.
 */
export function renderFrame(ctx: Ctx, project: VideoProject, baseTheme: ThemeConfig, timeSec: number, options: RenderOptions = {}): void {
  const { w: W, h: H } = DIMENSIONS[project.aspect];
  const idx = sceneAt(project.scenes, timeSec);
  // Some themes have several colourways, and scenes take turns wearing them.
  const theme = lookFor(withAccent(baseTheme, project.options.accent), Math.max(0, idx));
  const images = options.images ?? NO_IMAGES;
  const t = clamp(timeSec, 0, Math.max(0, project.duration));
  const { play, regions } = options;
  if (play) play.hits.length = 0;
  if (regions) regions.length = 0;
  // While a played video waits for an answer, its backdrop keeps moving.
  const flow = play ? play.clock : t;
  const base = ctx.getTransform();
  const bgOf = (i: number, k = i): BgInfo => {
    const s = project.scenes[i];
    return { W, H, t: flow, lang: project.language, handle: project.options.handle, k: Math.max(0, k), word: s?.highlight || s?.headline || project.name, power: POWER[project.options.energy], look: options.look };
  };

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  const scene = project.scenes[idx];
  if (!scene) drawBackground(ctx, theme, bgOf(0));
  else {
    const envFor = (s: Scene, at: number, look = theme): Env => ({
      ctx, W, H, theme: look, project, scene: withScore(s, project, play), play, lt: Math.max(0, at - s.start) + (s === project.scenes[0] ? HEAD_START : 0), dur: s.end - s.start, t: play ? flow : at,
      box: contentBox(project, look, s.layout), bn: project.language === "bn", images, look: options.look, regions,
    });
    // After a jump, the scene that leaves the screen is the one the viewer came from.
    const came = play?.from ? project.scenes.findIndex((s) => s.id === play.from) : -1;
    const was = came >= 0 ? came : idx - 1;
    const prev = project.scenes[was] ?? null;
    const len = Math.min(TRANSITION_TIME[scene.transition], (scene.end - scene.start) * 0.5);
    const q = prev && len > 0 ? span(t, scene.start, len) : 1;
    if (prev && q < 1) {
      const before = lookFor(withAccent(baseTheme, project.options.accent), was);
      const k = lerp(was, idx, ease.inOutCubic(q));
      transition(envFor(prev, prev.end - 0.0001, before), envFor(scene, t), scene.transition, q, bgOf(was, k), bgOf(idx, k), idx);
      if (play) play.hits.length = 0;
      if (regions) regions.length = 0;
    } else {
      drawBackground(ctx, theme, bgOf(idx));
      picture(envFor(scene, t));
      if (project.options.particles) drawParticles(ctx, theme, bgOf(idx));
      content(envFor(scene, t));
    }
    if (theme.foreground.length) drawForeground(ctx, theme, bgOf(idx));
    if (project.options.captions && scene.layout !== "kinetic-text") drawCaptions({ ...envFor(scene, t), t }, captionY(project));
  }
  // Painters report places in canvas pixels. Taps are compared in full-size pixels.
  const s = Math.hypot(base.a, base.b) || 1;
  for (const h of [...(play?.hits ?? []), ...(regions ?? [])]) {
    h.x = (h.x - base.e) / s;
    h.y = (h.y - base.f) / s;
    h.w /= s;
    h.h /= s;
  }

  overlay(ctx, project, theme, t, W, H, images, !!play, regions);
  if (options.safeZones) drawSafeZones(ctx, project, W, H);
  ctx.restore();
}

/** Full-frame picture behind the text, dimmed with the theme's own colour so words stay readable. */
function picture(env: Env): void {
  const { ctx, scene, images, W, H, theme, lt, dur } = env;
  if (!scene.imageId || (scene.imageMode === "card" && cardFits(scene.layout, W, H))) return;
  const img = images.get(scene.imageId);
  if (!img) return;
  faded(ctx, clamp(lt / 0.4 + (scene.start === 0 ? 1 : 0)), () => {
    drawCover(ctx, img, { x: 0, y: 0, w: W, h: H }, 1.02 + 0.09 * clamp(lt / dur));
    const dark = theme.mode === "dark";
    const c = theme.background.stops[theme.background.stops.length - 1].color;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, alpha(c, dark ? 0.66 : 0.76));
    g.addColorStop(0.5, alpha(c, dark ? 0.56 : 0.7));
    g.addColorStop(1, alpha(c, dark ? 0.86 : 0.88));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });
}

/**
 * Scene content seen through a camera that is never completely still. It drifts, pushes in or sways
 * as the theme likes, and leans in for a moment when the voice reaches the highlighted words.
 */
function content(env: Env): void {
  const { ctx, box, lt, dur, theme, scene, project } = env;
  const power = POWER[project.options.energy];
  const p = clamp(lt / Math.max(3, dur));
  const kind = theme.motion.camera;
  let zoom = 1 + 0.022 * ease.inOutSine(p) * Math.max(0.6, power);
  let turn = 0;
  let dx = 0;
  let dy = 0;
  if (kind === "push") zoom = 1 + 0.05 * p * power;
  else if (kind === "sway") {
    turn = Math.sin(lt * 0.9 + scene.start) * 0.0075 * power;
    dx = Math.sin(lt * 0.6) * 7 * power;
  } else if (kind === "float") {
    dx = Math.sin(lt * 0.55 + scene.start) * 9 * power;
    dy = Math.cos(lt * 0.7) * 9 * power;
  }
  const at = power > 0.5 ? highlightTime(scene, project.words) : null;
  if (at !== null && lt > at) zoom += 0.03 * power * Math.exp(-(lt - at) * 5) * clamp((lt - at) / 0.07);
  ctx.save();
  ctx.translate(dx, dy);
  around(ctx, box.x + box.w / 2, box.y + box.h / 2, zoom, turn, () => LAYOUT_PAINTERS[scene.layout](env));
  ctx.restore();
}

/** How one side of a transition is shown. The backdrop fades and clips with it, but only moves when `carry` is set. */
interface Side {
  alpha?: number;
  clip?: () => void;
  move?: () => void;
  carry?: boolean;
  /** Content only, for passes that redraw a side on top of itself. */
  bare?: boolean;
}

function transition(from: Env, to: Env, kind: TransitionKind, q: number, bgFrom: BgInfo, bgTo: BgInfo, index: number): void {
  const { ctx, W, H, theme } = to;
  const e = ease.inOutCubic(q);
  const pal = theme.palette;
  const varied = from.theme !== to.theme;
  const dots = to.project.options.particles;
  const side = (env: Env, bg: BgInfo, o: Side) => {
    ctx.save();
    ctx.globalAlpha *= clamp(o.alpha ?? 1);
    if (o.clip) {
      ctx.beginPath();
      o.clip();
      ctx.clip();
    }
    if (o.carry) o.move?.();
    if (varied && !o.bare) {
      drawBackground(ctx, env.theme, bg);
      if (dots) drawParticles(ctx, env.theme, bg);
    }
    if (!o.carry) o.move?.();
    picture(env);
    content(env);
    ctx.restore();
  };
  // A theme with one colourway keeps a single, continuous backdrop underneath both scenes.
  if (!varied) {
    drawBackground(ctx, theme, bgTo);
    if (dots) drawParticles(ctx, theme, bgTo);
  }
  /** The old scene. On a varied theme its backdrop stays solid while only its content fades. */
  const out = (o: Side = {}) => {
    if (varied && (o.alpha ?? 1) < 1) {
      drawBackground(ctx, from.theme, bgFrom);
      side(from, bgFrom, { ...o, bare: true });
    } else side(from, bgFrom, o);
  };
  const into = (o: Side = {}) => side(to, bgTo, o);
  const zoomAt = (s: number, turn = 0) => {
    ctx.translate(W / 2, H * 0.45);
    ctx.rotate(turn);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -H * 0.45);
  };

  switch (kind) {
    case "slide-up":
      out({ alpha: 1 - e, move: () => ctx.translate(0, -H * 0.34 * e) });
      into({ alpha: e, move: () => ctx.translate(0, H * 0.3 * (1 - e)) });
      break;
    case "slide-left":
      out({ alpha: 1 - e, move: () => ctx.translate(-W * 0.55 * e, 0) });
      into({ alpha: e, move: () => ctx.translate(W * 0.5 * (1 - e), 0) });
      break;
    case "zoom-pop":
      out({ alpha: 1 - q / 0.6, move: () => zoomAt(1 + 0.4 * ease.inCubic(q)) });
      into({ alpha: q * 2, move: () => zoomAt(0.72 + 0.28 * ease.spring(q)) });
      break;
    case "wipe": {
      // A slanted edge in the accent colour carries the new scene across.
      const slant = H * 0.16;
      const x = lerp(-slant - 40, W + slant + 40, e);
      const half = (left: boolean) => () => {
        ctx.moveTo(left ? -5 : W + 5, 0);
        ctx.lineTo(x + slant / 2, 0);
        ctx.lineTo(x - slant / 2, H);
        ctx.lineTo(left ? -5 : W + 5, H);
        ctx.closePath();
      };
      out({ clip: half(false) });
      into({ clip: half(true) });
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(x + slant / 2, -20);
      ctx.lineTo(x - slant / 2, H + 20);
      ctx.stroke();
      break;
    }
    case "iris": {
      const R = Math.max(1, Math.hypot(W, H) * 0.56 * e);
      out({ alpha: 1 - e });
      into({ clip: () => ctx.arc(W / 2, H * 0.45, R, 0, TAU) });
      ctx.strokeStyle = alpha(pal.accent, 1 - e);
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.45, R, 0, TAU);
      ctx.stroke();
      break;
    }
    case "push": {
      // Both scenes ride the same belt, with a quick start and a soft stop. Directions alternate.
      const p = ease.inOutCubic(ease.outCubic(q));
      const [vx, vy] = [[1, 0], [0, 1], [-1, 0]][index % 3];
      out({ carry: varied, move: () => ctx.translate(-vx * W * p, -vy * H * p) });
      into({ carry: varied, move: () => ctx.translate(vx * W * (1 - p), vy * H * (1 - p)) });
      break;
    }
    case "whip": {
      // Trailing copies stand in for motion blur, which keeps exports quick on every browser.
      const dir = index % 2 ? 1 : -1;
      const speed = Math.sin(q * Math.PI);
      const old = q < 0.5;
      const p = old ? ease.inCubic(q * 2) : 1 - ease.outCubic((q - 0.5) * 2);
      const env = old ? from : to;
      const at = (old ? -dir : dir) * W * 1.15 * p;
      if (varied) drawBackground(ctx, env.theme, old ? bgFrom : bgTo);
      for (let k = 3; k >= 0; k--) side(env, bgTo, { bare: true, alpha: k ? 0.24 * speed : 1 - 0.35 * speed, move: () => ctx.translate(at + dir * k * 70 * speed, 0) });
      ctx.fillStyle = pal.accent;
      for (let i = 0; i < 9; i++) {
        const w = W * (0.3 + rnd(211, i) * 0.7);
        const x = lerp(dir > 0 ? W * 1.2 : -W * 0.2 - w, dir > 0 ? -W * 0.4 - w : W * 1.4, clamp(q * 1.25 - rnd(212, i) * 0.25));
        ctx.globalAlpha = 0.5 * speed;
        ctx.fillRect(x, H * rnd(213, i), w, 3 + rnd(214, i) * 13);
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "panels": {
      // Bands of colour close over the old scene, then open on the new one.
      const cover = q < 0.5;
      if (cover) out({ move: () => zoomAt(1 + 0.08 * q) });
      else into({ move: () => zoomAt(1.06 - 0.06 * ease.outCubic((q - 0.5) * 2)) });
      const n = 5;
      const shades = [pal.accent, pal.accent2, mix(pal.accent, "#ffffff", 0.35), pal.accent2, mix(pal.accent, "#000000", 0.2)];
      for (let i = 0; i < n; i++) {
        const lag = i * 0.055;
        const p = cover ? ease.outCubic(clamp((q - lag) / 0.27)) : 1 - ease.inCubic(clamp((q - 0.5 - lag) / 0.27));
        const w = W / n + 6;
        const h = (H + 4) * p;
        ctx.fillStyle = shades[i];
        ctx.fillRect((W / n) * i, cover === (i % 2 === 0) ? H - h : -2, w, h);
      }
      break;
    }
    case "liquid": {
      out({ move: () => ctx.translate(0, -H * 0.05 * e) });
      const edge = (lift: number) => () => {
        const base = lerp(H * 1.16, -H * 0.18, e) - lift;
        ctx.moveTo(-5, H + 5);
        for (let i = 0; i <= 24; i++) {
          const x = (i / 24) * W;
          ctx.lineTo(x, base + Math.sin((i / 24) * TAU * 1.15 + q * 5 + index) * H * 0.055 + Math.sin((i / 24) * TAU * 2.3 - q * 7) * H * 0.022);
        }
        ctx.lineTo(W + 5, H + 5);
        ctx.closePath();
      };
      for (const [lift, c] of [[H * 0.075, pal.accent2], [H * 0.035, pal.accent]] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        edge(lift * (1 - Math.abs(e - 0.5) * 1.2))();
        ctx.fill();
      }
      if (!varied) {
        ctx.save();
        ctx.beginPath();
        edge(0)();
        ctx.clip();
        drawBackground(ctx, theme, bgTo);
        ctx.restore();
      }
      into({ clip: edge(0) });
      break;
    }
    case "split": {
      // The old scene is cut in two and the halves slide apart.
      const tall = H > W;
      const gap = ease.inOutCubic(q);
      into({ alpha: clamp(q * 1.6), move: () => zoomAt(0.86 + 0.14 * ease.outCubic(q)) });
      for (const s of [-1, 1]) {
        const shift = s * gap * (tall ? H : W) * 0.56;
        side(from, bgFrom, {
          carry: varied,
          alpha: varied ? 1 : 1 - gap,
          clip: () => (tall ? ctx.rect(0, s < 0 ? shift : H / 2 + shift, W, H / 2) : ctx.rect(s < 0 ? shift : W / 2 + shift, 0, W / 2, H)),
          move: () => (tall ? ctx.translate(0, shift) : ctx.translate(shift, 0)),
        });
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 1 - gap;
        if (tall) ctx.fillRect(0, H / 2 + shift - 5, W, 10);
        else ctx.fillRect(W / 2 + shift - 5, 0, 10, H);
        ctx.globalAlpha = 1;
      }
      break;
    }
    case "tiles": {
      const cols = Math.max(4, Math.round(W / 216));
      const size = W / cols;
      const rows = Math.ceil(H / size);
      const p = (c: number, r: number) => ease.outCubic(clamp(q * 1.9 - ((c + r) / (cols + rows)) * 0.8 - rnd(221, c * 31 + r) * 0.1));
      out({ alpha: varied ? 1 : 1 - e });
      ctx.fillStyle = pal.accent;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const v = p(c, r);
          if (v <= 0 || v >= 1) continue;
          ctx.globalAlpha = 0.9 * (1 - v);
          ctx.fillRect(c * size, r * size, size + 1, size + 1);
        }
      ctx.globalAlpha = 1;
      into({
        clip: () => {
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
              const v = p(c, r);
              if (v > 0) ctx.rect(c * size + (size * (1 - v)) / 2, r * size + (size * (1 - v)) / 2, size * v + 1, size * v + 1);
            }
        },
      });
      break;
    }
    case "glitch": {
      const f = Math.floor(q * 9);
      const now = q > 0.5 || rnd(231, f) > 0.72;
      const [env, bg] = now ? [to, bgTo] : [from, bgFrom];
      const power = Math.sin(q * Math.PI);
      if (varied) drawBackground(ctx, env.theme, bg);
      // The picture breaks into bands that jump sideways, a new pattern every few frames.
      let y = 0;
      for (let i = 0; y < H; i++) {
        const h = H * (0.05 + rnd(232 + f, i) * 0.15);
        const shift = rnd(233 + f, i) > 0.45 ? (rnd(234 + f, i) - 0.5) * W * 0.34 * power : 0;
        const top = y;
        side(env, bg, { bare: true, clip: () => ctx.rect(0, top, W, h + 1), move: () => ctx.translate(shift, 0) });
        if (Math.abs(shift) > W * 0.06) {
          ctx.globalAlpha = 0.6 * power;
          ctx.fillStyle = i % 2 ? "#19e3ff" : "#ff2e63";
          ctx.fillRect(shift > 0 ? 0 : W + shift, top + h * 0.3, Math.abs(shift), h * 0.22);
          ctx.globalAlpha = 1;
        }
        y += h;
      }
      break;
    }
    case "flash": {
      const old = q < 0.3;
      if (old) out({ move: () => zoomAt(1 + 0.25 * ease.inCubic(q / 0.3)) });
      else into({ move: () => zoomAt(1.12 - 0.12 * ease.outExpo((q - 0.3) / 0.7)) });
      const power = old ? ease.inCubic(q / 0.3) : 1 - ease.outCubic((q - 0.3) / 0.7);
      ctx.globalAlpha = 0.94 * power;
      ctx.fillStyle = theme.mode === "dark" ? "#ffffff" : pal.accent;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      break;
    }
    default:
      out({ alpha: 1 - q / 0.7 });
      into({ alpha: (q - 0.15) / 0.85 });
  }
}

function overlay(ctx: Ctx, project: VideoProject, theme: ThemeConfig, t: number, W: number, H: number, images: ImageMap, played: boolean, regions?: Region[]): void {
  const o = project.options;
  const tall = H > W;
  const p = theme.palette;

  // The player has a progress bar of its own.
  if (o.progressBar && !played && project.duration > 0) {
    ctx.fillStyle = alpha(p.text, 0.18);
    ctx.fillRect(0, 0, W, 9);
    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 0, W * clamp(t / project.duration), 9);
  }

  const logo = o.logoId ? images.get(o.logoId) : undefined;
  const masthead = theme.background.layers.some((l) => l.kind === "masthead");
  if ((o.handle && !masthead) || logo) {
    const size = 30;
    const label = masthead ? "" : o.handle;
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    setFont(ctx, label || "a", CAPTION_FONT, size);
    const tw = label ? ctx.measureText(label).width : 0;
    const lh = 52;
    const lw = logo ? Math.min(150, (logo.width / Math.max(1, logo.height)) * lh) : 0;
    const w = lw + (lw && tw ? 14 : 0) + tw;
    const x = tall ? (W - w) / 2 : W - w - 74 - theme.inset.right;
    const y = tall ? 148 + Math.min(theme.inset.top, 20) : 48 + Math.min(theme.inset.top, 44);
    if (logo) ctx.drawImage(logo, x, y, lw, lh);
    if (label) {
      const tx = x + lw + (lw ? 14 : 0);
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = alpha(theme.background.stops[0].color, 0.5);
      roundRect(ctx, tx - 20, y + 2, tw + 40, lh - 4, 24);
      ctx.fill();
      ctx.fillStyle = p.text;
      ctx.fillText(label, tx, y + baseline(label, CAPTION_FONT, size, lh));
      regions?.push({ raw: label, of: "handle", x: tx, y: y + 6, w: tw, h: lh - 12 });
    }
    ctx.restore();
  }

  if (o.waveform && project.envelope.length) {
    const bars = 27;
    const cy = tall ? 1572 : H - 40;
    const at = t * ENVELOPE_RATE;
    ctx.fillStyle = p.accent;
    for (let i = 0; i < bars; i++) {
      const k = at - Math.abs(i - (bars - 1) / 2) * 0.55;
      const a = Math.max(0, Math.floor(k));
      const v = lerp(project.envelope[a] ?? 0, project.envelope[a + 1] ?? 0, k - Math.floor(k));
      const h = 6 + v * (tall ? 62 : 42) * (0.55 + 0.45 * Math.cos(((i - (bars - 1) / 2) / bars) * Math.PI));
      roundRect(ctx, W / 2 + (i - (bars - 1) / 2) * 15 - 4, cy - h / 2, 8, h, 4);
      ctx.fill();
    }
  }
}

function drawSafeZones(ctx: Ctx, project: VideoProject, W: number, H: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(255,70,70,0.2)";
  ctx.strokeStyle = "rgba(255,120,120,0.95)";
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  const zones =
    project.aspect === "9:16"
      ? [[0, 0, W, 130], [0, H - 330, W, 330], [W - 130, H - 960, 130, 630]]
      : [[0, 0, W, H * 0.05], [0, H * 0.95, W, H * 0.05], [0, H * 0.05, W * 0.05, H * 0.9], [W * 0.95, H * 0.05, W * 0.05, H * 0.9]];
  for (const [x, y, w, h] of zones) {
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }
  ctx.restore();
}
