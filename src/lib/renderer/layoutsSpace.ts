import type { LayoutKind } from "../schema";
import { itemIcon } from "../iconWords";
import { SPIN, choicesOf, facing, isInteractive, landsOn, panelsOf, sidesOf, spun, wedgesOf } from "../play/state";
import { answerTime } from "./cues";
import { drawBlock, onColor, text, type TextBlock } from "./draw";
import type { Env } from "./env";
import { drawIcon } from "./icons";
import { burst, iconTile, plain, tint } from "./layoutsModern";
import { TAU, alpha, around, clamp, ease, faded, lerp, mix, mod, rnd, roundRect, span, type Ctx } from "./math";
import { sheet } from "./paint";
import { digits, headline, isTall, isWide, mark, stack, subtitle, touch, uniform } from "./parts";

/**
 * Scenes with depth: a wheel, boxes, a ring of cards and a cube. They are worked out in space and
 * drawn on the same flat canvas as everything else, so they work in every theme and in every browser.
 */

const solidOf = (c: string, spare: string) => (c.startsWith("#") ? c : spare);
/** The theme's card colour as solid matter: see-through ones take on what is behind them. */
function base(env: Env): string {
  const { palette, background, mode } = env.theme;
  if (palette.card.startsWith("#")) return palette.card;
  const [r, g, b, a = 1] = (/\(([^)]+)\)/.exec(palette.card)?.[1] ?? "").split(",").map(Number);
  if (![r, g, b, a].every(Number.isFinite)) return mode === "dark" ? "#20262e" : "#ffffff";
  const hex = `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  const behind = background.stops[Math.floor(background.stops.length / 2)].color;
  return a > 0.75 ? hex : mix(behind, hex, Math.max(a, 0.24));
}
const inks = (env: Env) => solidOf(env.theme.palette.text, env.theme.mode === "dark" ? "#ffffff" : "#101418");

type P2 = [number, number];
/** A viewer in front of the scene and a little above it. */
interface Eye {
  cx: number;
  cy: number;
  /** How far away the viewer stands. */
  d: number;
  /** How high. Below zero is above the middle. */
  up: number;
}
const seen = (e: Eye, x: number, y: number, z: number): [number, number, number] => {
  const s = e.d / Math.max(e.d * 0.15, e.d + z);
  return [e.cx + x * s, e.cy + e.up + (y - e.up) * s, s];
};
function shape(ctx: Ctx, pts: P2[]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/* ---------------------------------------------------------------- wheel */

/** Colours for neighbours that must not look alike. */
function wheelColors(env: Env, n: number): string[] {
  const p = env.theme.palette;
  const a = solidOf(p.accent, "#e2f46c");
  const b = solidOf(p.accent2, "#ff8f73");
  const c = base(env);
  const cycle = n % 4 === 0 ? [a, c, b, c] : n % 3 === 0 ? [a, c, b] : [a, c, b, c, mix(b, inks(env), 0.45)];
  return Array.from({ length: n }, (_, i) => cycle[i % cycle.length]);
}

/** A prize wheel. In a plain video it stops at the marked item, in an interactive one by chance. */
function wheel(env: Env): void {
  const { ctx, theme, scene, box, lt, dur, bn, project } = env;
  const pal = theme.palette;
  const items = wedgesOf(scene);
  if (items.length < 2) return plain(env);
  const tall = isTall(env);
  const wide = isWide(env);
  const n = items.length;
  const N = n < 5 ? n * 2 : n;
  const step = TAU / N;

  const colW = wide ? box.w * 0.44 : box.w;
  const head = headline(env, { max: tall ? 118 : wide ? 100 : 74, h: wide ? box.h * 0.5 : box.h * (tall ? 0.24 : 0.17), lines: wide ? 4 : 2, w: colW });
  const sub = wide ? subtitle(env, { w: colW }) : null;
  const top = wide ? 0 : (head?.h ?? -30) + 60;
  const R = Math.min(box.w * (wide ? 0.27 : 0.49), (box.h - top) * 0.455);
  const depth = R * 0.13;
  const free = wide ? 0 : Math.max(0, box.h - top - R * 2.16) / 2;
  const cx = wide ? box.x + box.w - R - 10 : box.x + box.w / 2;
  const cy = box.y + (wide ? box.h / 2 : top + free + R * 1.08);
  if (wide) stack(env, [head, sub], { ...box, w: colW });
  else head?.draw(box.y + free * 0.6);

  /* When it turns, and where it stops. */
  const pick = env.play?.picks[scene.id];
  let since: number;
  let winner: number;
  let start: number;
  const T = SPIN;
  if (env.play) {
    since = pick ? env.play.clock - pick.at : -1;
    winner = pick?.index ?? 0;
    start = pick ? pick.at : env.play.clock;
  } else {
    winner = landsOn(scene);
    const turn = Math.min(T, Math.max(1.4, dur * 0.52));
    const said = answerTime(scene, project.words, items[winner], turn + 0.5);
    const land = clamp(said ?? dur * 0.66, turn + 0.6, Math.max(turn + 0.6, dur - 1.3));
    since = ((lt - (land - turn)) * T) / turn;
    start = land - turn;
  }
  const drift = 0.22;
  const clock = env.play ? env.play.clock : lt;
  const idle = drift * (since > 0 ? start : clock);
  let rot = idle;
  let speed = drift;
  if (since > 0) {
    const seed = Math.round(start * 100);
    const lap = winner + n * Math.floor(rnd(811, seed) * (N / n));
    // The middle of its wedge ends below the pointer, give or take a little.
    const goal = -(lap + 0.5 + (rnd(812, seed) - 0.5) * 0.5) * step;
    const travel = TAU * 4 + mod(goal - idle, TAU);
    rot = idle + travel * spun(since);
    speed = (travel * (spun(since + 0.02) - spun(since))) / 0.02;
  }
  const done = since >= T;
  const after = since - T;

  /* Leaning back in space. */
  const lean = 0.3 + Math.sin(env.t * 0.7) * 0.03 + (env.look?.y ?? 0) * 0.12;
  const turn = Math.sin(env.t * 0.52) * 0.1 + (env.look?.x ?? 0) * 0.3 + (wide ? -0.12 : 0);
  const open = ease.spring(span(lt, 0.15, 1));
  if (open <= 0.001) return;
  const plane = (z: number, fn: () => void) => {
    ctx.save();
    ctx.translate(cx + Math.sin(turn) * z, cy + Math.sin(lean) * z);
    ctx.transform(Math.cos(turn), Math.sin(lean) * Math.sin(turn), 0, Math.cos(lean), 0, 0);
    ctx.scale(open, open);
    fn();
    ctx.restore();
  };
  const circle = (r: number) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
  };
  const ink = theme.mode === "dark" ? mix(base(env), "#000000", 0.45) : mix(inks(env), "#000000", 0.2);
  const rim = solidOf(pal.hlBg, solidOf(pal.accent, "#e2f46c"));
  const rimDark = mix(rim, "#000000", 0.42);
  const colors = wheelColors(env, N);

  // A soft shadow behind everything, then the thickness of the wheel, back to front.
  plane(depth * 1.5, () => {
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 26;
    circle(R);
    ctx.fillStyle = rimDark;
    ctx.fill();
  });
  const layers = 12;
  for (let i = layers; i > 0; i--)
    plane((depth * i) / layers, () => {
      circle(R);
      ctx.fillStyle = mix(rimDark, rim, 0.12 + 0.3 * (1 - i / layers));
      ctx.fill();
    });

  const r1 = R * 0.89;
  const blocks = uniform(env, items, r1 * Math.min(0.86, 1.12 * Math.sin(step / 2)), r1 * 0.26, tall ? 54 : 44, theme.type.display, 2);
  plane(0, () => {
    circle(R);
    ctx.fillStyle = rim;
    ctx.fill();
    circle(r1 + R * 0.018);
    ctx.fillStyle = ink;
    ctx.fill();
    const face = (at: number, a: number) => {
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.rotate(at);
      for (let j = 0; j < N; j++) {
        const from = -TAU / 4 + j * step;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r1, from, from + step);
        ctx.closePath();
        ctx.fillStyle = done && j % n !== winner ? mix(colors[j], ink, 0.36 * span(after, 0, 0.5)) : colors[j];
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      ctx.restore();
    };
    face(rot, 1);
    // At full speed the edges melt into each other, as they would for the eye.
    const blur = clamp((Math.abs(speed) - 7) / 9);
    if (blur > 0) for (let i = 1; i <= 3; i++) face(rot - (speed / 30) * (i / 4), 0.34 * blur);
    for (let j = 0; j < N; j++) {
      const i = j % n;
      const c = colors[j];
      const quiet = done && i !== winner ? 1 - 0.6 * span(after, 0, 0.5) : 1;
      faded(ctx, quiet * (1 - 0.72 * blur), () => {
        ctx.rotate(rot + (j + 0.5) * step);
        const size = r1 * (N > 7 ? 0.15 : 0.18);
        drawIcon(ctx, itemIcon(scene.itemIcons, items, i), 0, -r1 * 0.84, size, { color: onColor(c), stroke: 2.4 });
        drawBlock(env, blocks[i], -blocks[i].w / 2, -r1 * 0.72, { align: "center", color: onColor(c), motion: "none", plain: true });
      });
    }
    // Shine that stays where the light is while the wheel turns below it.
    const g = ctx.createLinearGradient(-r1, -r1, r1, r1);
    g.addColorStop(0, "rgba(255,255,255,0.3)");
    g.addColorStop(0.42, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(0,0,0,0.2)");
    circle(r1);
    ctx.fillStyle = g;
    ctx.fill();
    const lights = 24;
    for (let i = 0; i < lights; i++) {
      const a = (i / lights) * TAU;
      const chase = since > 0 && !done ? mod(i - Math.floor(clock * 22), 4) < 2 : done ? Math.floor(clock * 6) % 2 === i % 2 || after < 0.5 : Math.floor(clock * 2.4) % 2 === i % 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * 0.945, Math.sin(a) * R * 0.945, R * 0.021, 0, TAU);
      ctx.fillStyle = chase ? "#fffbe6" : rimDark;
      ctx.fill();
    }
  });

  /* The button in the middle stands out from the wheel. */
  const press = since > 0 ? Math.exp(-since * 7) : 0;
  const ready = !!env.play && !pick;
  const beat = ready ? 1 + 0.05 * Math.sin(env.t * 5) : 1;
  const hub = R * 0.235;
  const high = depth * (0.75 - 0.55 * press);
  for (let i = 5; i >= 0; i--)
    plane(-high * (1 - i / 5), () => {
      circle(hub * beat);
      ctx.fillStyle = i ? mix(rimDark, ink, 0.4) : "#ffffff";
      ctx.fill();
    });
  plane(-high, () => {
    const say = ready ? (bn ? "ঘোরান" : "SPIN") : "";
    ctx.scale(beat, beat);
    if (say) {
      const b = text(env, say, theme.type.display, { maxWidth: hub * 1.62, maxHeight: hub, max: hub * 0.72, min: 18, maxLines: 1 });
      drawBlock(env, b, -b.w / 2, -b.h / 2, { align: "center", color: "#12161a", motion: "none", plain: true });
    } else drawIcon(ctx, done ? itemIcon(scene.itemIcons, items, winner) : scene.icon || "sparkles", 0, 0, hub * 1.05, { color: "#12161a", stroke: 2.4 });
  });

  /* The pointer knocks against every edge that passes. */
  const phase = mod(rot, step) / step;
  const knock = clamp(Math.abs(speed) / 6) * (Math.abs(speed) > 9 ? 0.6 + 0.4 * Math.sin(clock * 60) : 1 - phase) * 0.42;
  plane(-depth * 0.5, () => {
    ctx.translate(0, -R * 1.0);
    ctx.rotate(-knock);
    const w = R * 0.1;
    const pin = () => {
      ctx.beginPath();
      ctx.moveTo(0, R * 0.2);
      ctx.quadraticCurveTo(-w * 1.25, R * 0.02, -w, -R * 0.03);
      ctx.arc(0, -R * 0.03, w, Math.PI, 0);
      ctx.quadraticCurveTo(w * 1.25, R * 0.02, 0, R * 0.2);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(4, 14);
    pin();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.fill();
    ctx.restore();
    pin();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -R * 0.03, w * 0.42, 0, TAU);
    ctx.fillStyle = ink;
    ctx.fill();
  });
  if (ready && open > 0.98) touch(env, "spin", 0, `${bn ? "চাকা ঘোরান" : "Spin the wheel"}: ${items.join(", ")}`, cx - R, cy - R, R * 2, R * 2);
  if (done) {
    prize(env, items[winner], itemIcon(scene.itemIcons, items, winner), cx, cy + R * 0.2, Math.min(R * 1.86, box.w), after - 0.12, colors[winner] === base(env) ? undefined : colors[winner]);
    burst(env, cx, cy - R * 0.3, after, 64, 1.2);
  }
}

/** What was won, on a card that jumps forward. */
function prize(env: Env, label: string, icon: string, cx: number, cy: number, w: number, since: number, color?: string): void {
  const { ctx, theme } = env;
  if (since <= 0) return;
  const fill = color ?? solidOf(theme.palette.accent, "#e2f46c");
  const ink = onColor(fill);
  const badge = Math.min(150, w * 0.2);
  const pad = 36;
  const b = text(env, label, theme.type.display, { maxWidth: w - badge - pad * 3, maxHeight: 220, max: isTall(env) ? 84 : 72, min: 30, maxLines: 3 });
  const h = Math.max(badge, b.h) + pad * 2;
  const p = ease.spring(span(since, 0, 0.9));
  // It sways slowly on its own axis, like something hanging in front of you.
  const swing = Math.sin(since * 1.9) * 0.11 * clamp(since);
  const bw = Math.min(w, b.layout.width + badge + pad * 3);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.transform(Math.cos(swing) * Math.max(0.01, p), swing * 0.24, 0, Math.max(0.01, p), 0, 0);
  roundRect(ctx, -bw / 2, -h / 2 + 16, bw, h, Math.min(theme.chrome.radius, 44));
  ctx.fillStyle = mix(fill, "#000000", 0.42);
  ctx.shadowColor = "rgba(0,0,0,0.42)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 22;
  ctx.fill();
  ctx.shadowColor = "transparent";
  roundRect(ctx, -bw / 2, -h / 2, bw, h, Math.min(theme.chrome.radius, 44));
  ctx.fillStyle = fill;
  ctx.fill();
  iconTile(env, icon, -bw / 2 + pad, -badge / 2, badge, ink, span(since, 0.2, 0.5));
  drawBlock(env, { ...b, w: b.layout.width + 2 }, -bw / 2 + pad * 2 + badge, -b.h / 2, { color: ink, motion: "none", plain: true });
  ctx.restore();
}

/* ----------------------------------------------------------- gift boxes */

interface BoxPose {
  cx: number;
  cy: number;
  /** Half the width of its foot. */
  a: number;
  yaw: number;
  color: string;
  band: string;
  /** 0 closed, 1 wide open. */
  open: number;
  number: string;
  squash: number;
}

function giftBox(env: Env, b: BoxPose): void {
  const { ctx } = env;
  const { a } = b;
  const high = a * 1.36;
  const lid = a * 0.42;
  const eye: Eye = { cx: b.cx, cy: b.cy, d: a * 9, up: -a * 3.4 };
  const turn = (x: number, z: number): P2 => [x * Math.cos(b.yaw) - z * Math.sin(b.yaw), x * Math.sin(b.yaw) + z * Math.cos(b.yaw)];
  const at = (x: number, y: number, z: number): P2 => {
    const [rx, rz] = turn(x, z);
    const q = seen(eye, rx, y, rz);
    return [q[0], q[1]];
  };
  const quad = (pts: P2[], fill: string) => {
    shape(ctx, pts);
    ctx.fillStyle = fill;
    ctx.fill();
    // Closes the hairline between two faces.
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  /** Four walls and a top. Only what faces the viewer is painted. */
  const block = (r: number, y0: number, y1: number, top: boolean) => {
    for (let k = 0; k < 4; k++) {
      const c = Math.round(Math.cos((k * Math.PI) / 2));
      const s = Math.round(Math.sin((k * Math.PI) / 2));
      // Corners along this wall, seen from outside.
      const p = (u: number): P2 => [c * u * r + s * r, s * u * r - c * r];
      const left = at(p(-1)[0], y0, p(-1)[1]);
      const right = at(p(1)[0], y0, p(1)[1]);
      if (right[0] - left[0] < 1) continue;
      const light = 0.5 + 0.5 * Math.cos(b.yaw + (k * Math.PI) / 2 + 0.55);
      const strip = (u0: number, u1: number, fill: string) => {
        const [x0, z0] = p(u0);
        const [x1, z1] = p(u1);
        quad([at(x0, y0, z0), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z0)], mix(mix(fill, "#000000", 0.44 * (1 - light)), "#ffffff", 0.08 * light));
      };
      strip(-1, 1, b.color);
      strip(-0.2, 0.2, b.band);
    }
    if (!top) return;
    const cap = (x0: number, x1: number, z0: number, z1: number, fill: string) => quad([at(x0 * r, y1, z0 * r), at(x1 * r, y1, z0 * r), at(x1 * r, y1, z1 * r), at(x0 * r, y1, z1 * r)], mix(fill, "#ffffff", 0.22));
    cap(-1, 1, -1, 1, b.color);
    cap(-0.2, 0.2, -1, 1, b.band);
    cap(-1, 1, -0.2, 0.2, b.band);
  };
  // Shadow on the ground.
  ctx.save();
  ctx.translate(b.cx, b.cy + high * 0.62);
  ctx.scale(1, 0.3);
  const g = ctx.createRadialGradient(0, 0, a * 0.2, 0, 0, a * 2);
  g.addColorStop(0, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-a * 2, -a * 2, a * 4, a * 4);
  ctx.restore();

  ctx.save();
  ctx.translate(b.cx, b.cy + high / 2);
  ctx.scale(1 + b.squash * 0.5, 1 - b.squash);
  ctx.translate(-b.cx, -(b.cy + high / 2));
  const y0 = high / 2;
  const y1 = -high / 2;
  block(a, y0, y1, false);
  // The inside, dark at first and then full of light.
  const mouth = [at(-a, y1, -a), at(a, y1, -a), at(a, y1, a), at(-a, y1, a)];
  shape(ctx, mouth);
  ctx.fillStyle = mix(mix(b.color, "#000000", 0.72), "#fff3c4", clamp(b.open * 1.6));
  ctx.fill();
  if (b.open > 0) {
    const w = a * (1.1 + 1.5 * b.open);
    const up = a * 4.2 * b.open;
    const top = b.cy + y1 - up;
    const [ml, mr] = [Math.min(...mouth.map((m) => m[0])), Math.max(...mouth.map((m) => m[0]))];
    const my = (Math.min(...mouth.map((m) => m[1])) + Math.max(...mouth.map((m) => m[1]))) / 2;
    const beam = ctx.createLinearGradient(0, my, 0, Math.min(top, my - 1));
    beam.addColorStop(0, `rgba(255,243,196,${(0.75 * clamp(b.open * 2)).toFixed(3)})`);
    beam.addColorStop(1, "rgba(255,243,196,0)");
    shape(ctx, [[ml, my], [mr, my], [b.cx + w * 1.5, top], [b.cx - w * 1.5, top]]);
    ctx.fillStyle = beam;
    ctx.fill();
  }
  // Its number, on the crossing of the bands in front.
  if (b.number && b.open <= 0 && Math.cos(b.yaw) > 0.3) {
    const [fx, fy] = at(0, high * 0.06, -a);
    const r = a * 0.34;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.transform(Math.max(0.2, Math.cos(b.yaw)), 0.12 * Math.sin(b.yaw), 0, 1, 0, 0);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    const t = text(env, b.number, env.theme.type.display, { maxWidth: r * 1.7, maxHeight: r * 1.6, max: r * 1.3, min: 12, maxLines: 1 });
    drawBlock(env, t, -t.w / 2, -t.h / 2, { align: "center", color: "#12161a", motion: "none", plain: true });
    ctx.restore();
  }
  ctx.restore();

  // The lid flies off, turning as it goes.
  const fly = ease.outCubic(b.open);
  faded(ctx, 1 - clamp((b.open - 0.55) * 2.4), () => {
    ctx.save();
    ctx.translate(b.cx + a * 2.1 * fly, b.cy + y1 - a * 2.5 * fly + a * 1.5 * b.open * b.open + b.squash * high * 1.1);
    ctx.rotate(fly * 1.15);
    ctx.translate(-b.cx, -(b.cy + y1));
    block(a * 1.09, y1 + lid * 0.72, y1 - lid * 0.28, true);
    const [kx, ky] = at(0, y1 - lid * 0.28, 0);
    // A bow: two loops, two ends and a knot.
    for (const s of [-1, 1]) {
      const loop = (k: number, fill: string) => {
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.bezierCurveTo(kx + s * a * 0.3 * k, ky - a * 0.95 * k, kx + s * a * 1.15 * k, ky - a * 0.72 * k, kx + s * a * 0.86 * k, ky - a * 0.2 * k);
        ctx.quadraticCurveTo(kx + s * a * 0.6 * k, ky + a * 0.08 * k, kx, ky);
        ctx.fillStyle = fill;
        ctx.fill();
      };
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.quadraticCurveTo(kx + s * a * 0.4, ky + a * 0.02, kx + s * a * 0.62, ky + a * 0.3);
      ctx.lineTo(kx + s * a * 0.36, ky + a * 0.36);
      ctx.quadraticCurveTo(kx + s * a * 0.22, ky + a * 0.1, kx, ky);
      ctx.fillStyle = mix(b.band, "#000000", 0.2);
      ctx.fill();
      loop(1, mix(b.band, "#ffffff", s < 0 ? 0.16 : 0.04));
      loop(0.62, mix(b.band, "#000000", 0.32));
    }
    ctx.beginPath();
    ctx.arc(kx, ky - a * 0.1, a * 0.17, 0, TAU);
    ctx.fillStyle = mix(b.band, "#ffffff", 0.1);
    ctx.fill();
    ctx.restore();
  });
}

/** Closed boxes with something inside. One is opened, by a hand or by the video itself. */
function giftBoxes(env: Env): void {
  const { ctx, theme, scene, box, lt, dur, project, bn } = env;
  const items = choicesOf(scene);
  if (!items.length) return plain(env);
  const pal = theme.palette;
  const n = items.length;
  const tall = isTall(env);
  const head = headline(env, { max: tall ? 126 : 88, h: box.h * 0.26, lines: 2 });
  const cols = isWide(env) ? n : n < 3 ? n : n === 3 && !tall ? 3 : 2;
  const rows = Math.ceil(n / cols);
  const room = box.h - (head?.h ?? 0) - 60;
  const cw = Math.min(box.w / cols, 620);
  const ch = Math.min(room / rows, cw * 1.25);
  const a = Math.min(cw * 0.325, ch * 0.27);
  const pick = env.play?.picks[scene.id];
  const mine = env.play ? pick?.index : landsOn(scene);
  const auto = clamp(answerTime(scene, project.words, items[landsOn(scene)], 1.2) ?? dur * 0.5, Math.min(1.5, dur * 0.4), Math.max(1.5, dur - 2.2)) - 0.5;
  const since = env.play ? (pick ? env.play.clock - pick.at : -1) : lt - auto;
  const colors = [solidOf(pal.accent, "#e2f46c"), solidOf(pal.accent2, "#ff8f73"), solidOf(pal.hlBg, "#7fb8ff")];
  const free = env.play && !pick;
  stack(env, [
    head,
    {
      h: rows * ch,
      gap: 60,
      draw: (y0) => {
        const midX = box.x + box.w / 2;
        const midY = y0 + (rows * ch) / 2;
        const spot = (i: number): P2 => {
          const row = Math.floor(i / cols);
          const inRow = Math.min(cols, n - row * cols);
          return [midX + ((i % cols) - (inRow - 1) / 2) * cw, y0 + (row + 0.62) * ch];
        };
        const one = (i: number) => {
          const p = span(lt, 0.3 + i * 0.13, 0.8);
          if (p <= 0) return;
          const chosen = since > 0 && i === mine;
          const others = since > 0 && i !== mine ? span(since, 0.1, 0.5) : 0;
          const [sx, sy] = spot(i);
          // The chosen one comes to the middle, big enough for the moment.
          const come = chosen ? ease.inOutCubic(span(since, 0, 0.5)) : 0;
          const size = lerp(a, Math.min(box.w * 0.23, rows * ch * 0.2, a * 1.7), come);
          const shake = chosen ? Math.sin(since * 46) * 0.09 * span(since, 0.12, 0.2) * (1 - span(since, 0.5, 0.12)) : 0;
          const hop = !since || since < 0 ? Math.max(0, Math.sin((env.t * 1.5 - i * 0.55) % 6.283)) ** 6 : 0;
          const drop = 1 - ease.outBack(p);
          const land = Math.exp(-((lt - 0.3 - i * 0.13 - 0.42) ** 2) * 60) * 0.12;
          faded(ctx, clamp(p * 4) * (1 - 0.78 * others), () =>
            around(ctx, sx, sy, 1 - 0.14 * others, shake, () =>
              giftBox(env, {
                cx: lerp(sx, midX, come), cy: lerp(sy, midY + rows * ch * 0.27, come) - drop * 420 - hop * a * 0.5,
                a: size, yaw: 0.62 + Math.sin(env.t * 0.8 + i * 1.9) * 0.16 + (env.look?.x ?? 0) * 0.3 + (1 - p) * 2.4,
                color: colors[i % 3], band: solidOf(i % 3 === 1 ? pal.accent : pal.accent2, "#ffffff") === colors[i % 3] ? "#ffffff" : mix(solidOf(i % 3 === 1 ? pal.accent : pal.accent2, "#ffffff"), "#ffffff", 0.1),
                open: chosen ? ease.outCubic(span(since, 0.6, 0.9)) : 0, number: n > 1 ? digits(env, i + 1) : "", squash: land + (chosen ? 0.16 * Math.sin(Math.PI * span(since, 0.42, 0.24)) : 0),
              }),
            ),
          );
          if (p >= 1 && free) touch(env, "pick", i, n > 1 ? (bn ? `বাক্স ${digits(env, i + 1)}` : `Box ${i + 1}`) : bn ? "বাক্সটি খুলুন" : "Open the box", sx - cw * 0.46, sy - ch * 0.56, cw * 0.92, ch * 0.92);
        };
        items.forEach((_, i) => i !== mine && one(i));
        if (mine !== undefined) one(mine);
        if (since > 0.7 && mine !== undefined) {
          const rise = ease.outBack(span(since, 0.75, 0.8));
          const top = midY - rows * ch * 0.14;
          prize(env, items[mine], itemIcon(scene.itemIcons, items, mine), midX, lerp(midY + rows * ch * 0.1, top, rise), Math.min(box.w, 900), since - 0.75, onlyIf(colors[mine % 3]));
          burst(env, midX, midY, since - 0.62, 70, 1.25);
        }
      },
    },
  ]);
}
const onlyIf = (c: string) => (c.startsWith("#") ? c : undefined);

/* -------------------------------------------------------- cards in space */

/** A flat card standing somewhere in space, turned around its own middle. */
interface Panel {
  x: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  r: number;
}
/** The outline of a card as the viewer sees it. `back` moves it away along its own thickness. */
function outline(eye: Eye, p: Panel, back = 0): P2[] {
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const at = (u: number, v: number): P2 => {
    const q = seen(eye, p.x + u * c - back * s, v, p.z + u * s + back * c);
    return [q[0], q[1]];
  };
  if (p.r < 1) return [at(-p.w / 2, -p.h / 2), at(p.w / 2, -p.h / 2), at(p.w / 2, p.h / 2), at(-p.w / 2, p.h / 2)];
  const out: P2[] = [];
  for (const [sx, sy, from] of [[1, -1, -TAU / 4], [1, 1, 0], [-1, 1, TAU / 4], [-1, -1, TAU / 2]])
    for (let k = 0; k <= 5; k++) {
      const a = from + (k / 5) * (TAU / 4);
      out.push(at(sx * (p.w / 2 - p.r) + Math.cos(a) * p.r, sy * (p.h / 2 - p.r) + Math.sin(a) * p.r));
    }
  return out;
}
const facesUs = (o: P2[]) => {
  let area = 0;
  o.forEach(([x, y], i) => {
    const [x2, y2] = o[(i + 1) % o.length];
    area += x * y2 - x2 * y;
  });
  return area > 0;
};

/** Lays a painted sheet on a card in space, in upright strips, so that near things are larger than far ones. */
function drape(ctx: Ctx, eye: Eye, p: Panel, img: CanvasImageSource & { width: number; height: number }): void {
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  // Each strip follows the slant of the card's middle line, so only the change in height is left to share out.
  const at = (u: number) => seen(eye, p.x + u * c, 0, p.z + u * s);
  let [x0, m0, s0] = at(-p.w / 2);
  const n = clamp(Math.ceil((p.h * Math.abs(at(p.w / 2)[2] - s0)) / 1.3), 1, 96);
  const m = ctx.getTransform();
  const hair = 1.6 / Math.max(0.05, Math.hypot(m.a, m.b));
  const cut = img.width / n;
  for (let i = 0; i < n; i++) {
    const [x1, m1, s1] = at(-p.w / 2 + ((i + 1) / n) * p.w);
    const high = (p.h * (s0 + s1)) / 2;
    ctx.save();
    ctx.transform(1, (m1 - m0) / Math.max(0.01, x1 - x0), 0, 1, x0, m0);
    // Every strip reaches a hair under the next one, so no seam shows between them.
    const wide = Math.max(0.01, x1 - x0);
    const more = i < n - 1 ? Math.min(cut, (hair / wide) * cut) : 0;
    ctx.drawImage(img, i * cut, 0, cut + more, img.height, 0, -high / 2, wide * (1 + more / cut), high);
    ctx.restore();
    [x0, m0, s0] = [x1, m1, s1];
  }
}

const looks = new WeakMap<object, number>();
let lookCount = 0;
/** A short name for the exact colours and type in use, which a scene may have changed. */
const lookOf = (env: Env) => {
  const known = looks.get(env.theme);
  if (known) return known;
  looks.set(env.theme, ++lookCount);
  return lookCount;
};

interface Written {
  title: TextBlock;
  more: TextBlock | null;
  badge: number;
  top: number;
  gap: number;
}
/** What stands on a card: icon, title, and the words below it. */
function written(env: Env, title: string, more: string, w: number, h: number): Written {
  const { theme } = env;
  const pad = w * 0.1;
  const badge = Math.min(w * 0.3, h * 0.26);
  const t = text(env, title, theme.type.display, { maxWidth: w - pad * 2, maxHeight: h * (more ? 0.3 : 0.46), max: w * 0.165, min: 24, maxLines: 3 });
  const m = more ? text(env, more, theme.type.body, { maxWidth: w - pad * 2, maxHeight: h * 0.27, max: Math.min(w * 0.086, 48), min: 20, maxLines: 4 }) : null;
  const gap = h * 0.05;
  const total = badge + gap * 1.3 + t.h + (m ? gap * 0.7 + m.h : 0);
  return { title: t, more: m, badge, gap, top: Math.max(pad * 0.7, (h - total) / 2) };
}
function writeCard(env: Env, c: Ctx, W: Written, w: number, fill: string, icon: string, tile: string): void {
  const flat: Env = { ...env, ctx: c, regions: undefined, play: undefined, lt: 99 };
  const ink = onColor(fill);
  const pad = w * 0.1;
  iconTile(flat, icon, (w - W.badge) / 2, W.top, W.badge, tile);
  const y = W.top + W.badge + W.gap * 1.3;
  drawBlock(flat, W.title, pad, y, { align: "center", color: ink, motion: "none", plain: true });
  if (W.more) drawBlock(flat, W.more, pad, y + W.title.h + W.gap * 0.7, { align: "center", color: mix(ink, fill, 0.18), motion: "none", plain: true });
}

/** Cards standing in a ring that can be turned by hand. */
function carousel(env: Env): void {
  const cards = panelsOf(env.scene);
  if (cards.length < 2) return plain(env);
  const { theme, box, scene, lt, project, ctx } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const head = headline(env, { max: tall ? 122 : 84, h: box.h * 0.22, lines: 2 });
  const room = box.h - (head?.h ?? -40) - 56;
  const h = Math.min(room * 0.84, tall ? 860 : 620);
  const w = Math.min(h * (tall ? 0.78 : 0.84), box.w * 0.64);
  const m = sidesOf(scene);
  const step = TAU / m;
  const pos = facing(scene, project.words, lt, env.play);
  const R = Math.max(w * 0.94, (w * 1.1) / 2 / Math.tan(Math.PI / m));
  const card = base(env);
  const comic = theme.chrome.card === "comic" || theme.chrome.radius < 8;
  const edge = comic ? "#101418" : mix(card, theme.mode === "dark" ? "#ffffff" : "#000000", 0.16);
  const thick = w * 0.045;
  const r = Math.min(theme.chrome.radius, 46);
  const haze = theme.background.stops[Math.floor(theme.background.stops.length / 2)].color;
  const icons = cards.map((c) => itemIcon(scene.itemIcons, scene.items, c.i));
  stack(env, [
    head,
    {
      h: room,
      gap: 56,
      draw: (y0) => {
        const open = ease.outBack(span(lt, 0.1, 0.9));
        if (open <= 0) return;
        const eye: Eye = { cx: box.x + box.w / 2, cy: y0 + room / 2 - h * 0.05, d: w * 3.4, up: -h * (0.62 + (env.look?.y ?? 0) * 0.2) };
        const sway = (env.look?.x ?? 0) * 0.12 + Math.sin(env.t * 0.7) * 0.02;
        const ring = Array.from({ length: m }, (_, j) => {
          // How far this card stands from the front, the short way around.
          const off = mod(j - pos + m / 2, m) - m / 2;
          const a = off * step + sway;
          return { off, a, i: j % cards.length, z: R * (1 - Math.cos(a)), alpha: 1 - clamp((Math.abs(a) - 1.75) / 0.5) };
        }).filter((x) => x.alpha > 0).sort((x, y) => y.z - x.z);
        faded(ctx, clamp(lt * 4), () =>
          around(ctx, eye.cx, eye.cy, 0.55 + 0.45 * open, 0, () => {
            const stand = ({ off, a, i, z }: (typeof ring)[number]) => {
              const near = clamp(1 - Math.abs(off));
              const back = z / (2 * R);
              const p: Panel = { x: R * Math.sin(a), z: z - near * w * 0.12, yaw: a * 0.55, w, h, r };
              const rim = outline(eye, p, thick);
              const front = outline(eye, p);
              // Its shadow lies on the floor below it.
              const [gx, gy, gs] = seen(eye, p.x, h * 0.55, p.z);
              ctx.save();
              ctx.translate(gx, gy);
              ctx.scale(1, 0.13);
              const g = ctx.createRadialGradient(0, 0, w * 0.1 * gs, 0, 0, w * 0.66 * gs);
              g.addColorStop(0, `rgba(0,0,0,${(0.36 * (1 - back * 0.7)).toFixed(3)})`);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = g;
              ctx.fillRect(-w * gs, -w * gs, w * 2 * gs, w * 2 * gs);
              ctx.restore();
              for (const o of [rim, outline(eye, p, thick / 2)]) {
                shape(ctx, o);
                ctx.fillStyle = mix(edge, "#000000", 0.34);
                ctx.fill();
              }
              const W = written(env, cards[i].title, cards[i].more, w, h);
              const img = sheet(ctx, `ring|${lookOf(env)}|${w.toFixed(1)}x${h.toFixed(1)}|${cards[i].title}|${cards[i].more}|${icons[i]}|${i}`, w, h, (c) => {
                c.fillStyle = card;
                c.fillRect(0, 0, w, h);
                const top = c.createLinearGradient(0, 0, w * 0.6, h);
                top.addColorStop(0, "rgba(255,255,255,0.16)");
                top.addColorStop(0.5, "rgba(255,255,255,0)");
                top.addColorStop(1, "rgba(0,0,0,0.07)");
                c.fillStyle = top;
                c.fillRect(0, 0, w, h);
                writeCard(env, c, W, w, card, icons[i], tint(env, i));
              });
              ctx.save();
              shape(ctx, front);
              ctx.clip();
              ctx.fillStyle = card;
              ctx.fill();
              drape(ctx, eye, p, img);
              // Farther cards sink into the colour behind them, and light slides over the front one.
              if (back > 0.02) {
                shape(ctx, front);
                ctx.fillStyle = alpha(haze, clamp(back * 1.5, 0, 0.78));
                ctx.fill();
              }
              if (near > 0.02) {
                const [lx] = seen(eye, p.x - w / 2, 0, p.z);
                const at = lx + w * (0.5 - off * 1.6 + (((env.t * 0.16) % 1) * 3 - 1.5));
                const shine = ctx.createLinearGradient(at - w * 0.22, 0, at + w * 0.22, w * 0.16);
                shine.addColorStop(0, "rgba(255,255,255,0)");
                shine.addColorStop(0.5, `rgba(255,255,255,${(0.2 * near).toFixed(3)})`);
                shine.addColorStop(1, "rgba(255,255,255,0)");
                shape(ctx, front);
                ctx.fillStyle = shine;
                ctx.fill();
              }
              ctx.restore();
              shape(ctx, front);
              ctx.lineWidth = comic ? 7 : 3 + 3 * near;
              ctx.strokeStyle = comic ? "#101418" : near > 0.4 ? mix(edge, solidOf(pal.accent, "#e2f46c"), clamp((near - 0.4) * 1.7)) : edge;
              ctx.stroke();
              if (near > 0.7) {
                const [tx, ty, ts] = seen(eye, p.x - w * 0.4, -h / 2 + W.top + W.badge + W.gap * 1.3, p.z);
                mark(env, cards[i].title, tx, ty, w * 0.8 * ts, W.title.h * ts);
                if (W.more) mark(env, cards[i].more, tx, ty + (W.title.h + W.gap * 0.7) * ts, w * 0.8 * ts, W.more.h * ts);
              }
            };
            for (const one of ring) faded(ctx, one.alpha, () => stand(one));
          }),
        );
        turners(env, cards[mod(Math.round(pos), m) % cards.length], w, y0, room);
        dots(env, cards.length, mod(pos, cards.length), box.x + box.w / 2, y0 + room / 2 + h * 0.5 + 44);
      },
    },
  ]);
}

/** Where a hand can turn the ring: the left, the card in front and the right. */
function turners(env: Env, now: { title: string; more: string }, w: number, y: number, h: number): void {
  if (!env.play || env.lt < 0.9 || !isInteractive(env.scene)) return;
  const { box, bn } = env;
  const mid = box.x + box.w / 2;
  const side = (box.w - w) / 2;
  touch(env, "turn", 1, [now.title, now.more].filter(Boolean).join(". "), mid - w / 2, y, w, h);
  touch(env, "turn", -1, bn ? "আগেরটি" : "The one before", box.x, y, side, h);
  touch(env, "turn", 1, bn ? "পরেরটি" : "The next one", box.x + box.w - side, y, side, h);
}
function dots(env: Env, n: number, at: number, cx: number, y: number): void {
  const { ctx } = env;
  const ink = inks(env);
  for (let i = 0; i < n; i++) {
    const d = Math.min(Math.abs(at - i), n - Math.abs(at - i));
    const on = clamp(1 - d);
    const x = cx + (i - (n - 1) / 2) * 40;
    roundRect(ctx, x - 8 - on * 9, y - 8, 16 + on * 18, 16, 8);
    ctx.fillStyle = on > 0.02 ? mix(solidOf(ink, "#ffffff"), solidOf(env.theme.palette.accent, "#e2f46c"), on) : alpha(ink, 0.4);
    ctx.fill();
  }
}

/** A cube that carries one thing on each side. */
function cube(env: Env): void {
  const cards = panelsOf(env.scene);
  if (!cards.length) return plain(env);
  const { theme, box, scene, lt, project, ctx } = env;
  const pal = theme.palette;
  const tall = isTall(env);
  const wide = isWide(env);
  const colW = wide ? box.w * 0.46 : box.w;
  const head = headline(env, { max: tall ? 126 : wide ? 104 : 76, h: wide ? box.h * 0.56 : box.h * 0.2, lines: wide ? 4 : 2, w: colW });
  const sub = wide ? subtitle(env, { w: colW }) : null;
  if (wide) stack(env, [head, sub], { ...box, w: colW });
  const top = wide ? 0 : (head?.h ?? -40) + 50;
  const room = box.h - top;
  const areaW = wide ? box.w - colW - 20 : box.w;
  // A cube seen across its corner is almost half as wide again as one side.
  const w = Math.min(areaW / 1.62, room * 0.66);
  const h = w;
  const free = Math.max(0, room - w * 1.62) / 2;
  if (!wide) head?.draw(box.y + free * 0.6);
  const pos = facing(scene, project.words, lt, env.play);
  const open = ease.spring(span(lt, 0.1, 1.1));
  if (open <= 0.001) return;
  const bounce = Math.sin(env.t * 1.3) * w * 0.018;
  const eye: Eye = { cx: wide ? box.x + box.w - areaW / 2 : box.x + box.w / 2, cy: box.y + top + room * 0.545 + bounce, d: w * 4.2, up: -w * (1.72 + (env.look?.y ?? 0) * 0.35) };
  const still = 1 - clamp(Math.abs(pos - Math.round(pos)) * 3);
  // It never stands quite straight, so that a second side can always be seen.
  const rest = 0.4 + Math.sin(env.t * 0.6) * 0.1 + (env.look?.x ?? 0) * 0.3;
  const angle = (j: number) => ((j - pos) * TAU) / 4 + rest * (0.55 + 0.45 * still);
  const paints = [solidOf(pal.accent, "#e2f46c"), base(env), solidOf(pal.accent2, "#ff8f73"), base(env)];
  if (paints[1] === paints[0]) paints[1] = paints[3] = mix(paints[0], inks(env), 0.7);
  const seam = theme.chrome.radius < 8 || theme.chrome.card === "comic" ? "#101418" : null;

  const [gx, gy] = seen(eye, 0, h / 2, w / 2);
  ctx.save();
  ctx.translate(gx, gy + w * 0.05 - bounce);
  ctx.scale(1, 0.3);
  const g = ctx.createRadialGradient(0, 0, w * 0.2, 0, 0, w * 1.05);
  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-w * 1.1, -w * 1.1, w * 2.2, w * 2.2);
  ctx.restore();

  around(ctx, eye.cx, eye.cy, open, 0, () => {
    const sides = [0, 1, 2, 3].map((j) => {
      const a = angle(j);
      const p: Panel = { x: (w / 2) * Math.sin(a), z: (w / 2) * (1 - Math.cos(a)), yaw: a, w, h, r: 0 };
      return { j, a, p, o: outline(eye, p) };
    });
    // The lid of the cube, seen from above.
    const lid = [0, 1, 2, 3].map((j): P2 => {
      const a = angle(j) - Math.PI / 4;
      const q = seen(eye, (w / Math.SQRT2) * Math.sin(a), -h / 2, w / 2 - (w / Math.SQRT2) * Math.cos(a));
      return [q[0], q[1]];
    });
    shape(ctx, lid);
    ctx.fillStyle = mix(paints[1] === "#ffffff" ? "#f1f3f4" : paints[1], "#ffffff", 0.24);
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = seam ? 7 : 3;
    ctx.strokeStyle = seam ?? alpha("#ffffff", 0.45);
    ctx.stroke();
    for (const { j, a, p, o } of sides.sort((x, y) => y.p.z - x.p.z)) {
      if (!facesUs(o)) continue;
      const c = cards[j % cards.length];
      // With three things to say, the fourth side carries the sign of the scene.
      const spare = cards.length === 3 && j === 3;
      const fill = paints[j];
      const icon = spare ? scene.icon || "sparkles" : itemIcon(scene.itemIcons, scene.items, c.i);
      const W = written(env, c.title, c.more, w, h);
      const tile = onColor(fill);
      const img = sheet(ctx, `cube|${lookOf(env)}|${w.toFixed(1)}|${spare ? "" : c.title}|${c.more}|${icon}|${j}`, w, h, (k) => {
        k.fillStyle = fill;
        k.fillRect(0, 0, w, h);
        if (spare) drawIcon(k, icon, w / 2, h / 2, w * 0.56, { color: onColor(fill), stroke: 1.9 });
        else writeCard(env, k, W, w, fill, icon, tile);
      });
      ctx.save();
      shape(ctx, o);
      ctx.clip();
      ctx.fillStyle = fill;
      ctx.fill();
      drape(ctx, eye, p, img);
      const dim = 0.42 * (1 - Math.cos(a - 0.12));
      shape(ctx, o);
      ctx.fillStyle = `rgba(0,0,0,${clamp(dim, 0, 0.5).toFixed(3)})`;
      ctx.fill();
      ctx.restore();
      shape(ctx, o);
      ctx.strokeStyle = seam ?? alpha("#ffffff", 0.34);
      ctx.stroke();
      if (Math.abs(a) < 0.7 && !spare) {
        const [tx, ty, ts] = seen(eye, p.x - w * 0.4 * Math.cos(a), -h / 2 + W.top + W.badge + W.gap * 1.3, p.z - w * 0.4 * Math.sin(a));
        mark(env, c.title, tx, ty, w * 0.8 * ts * Math.cos(a), W.title.h * ts);
        if (W.more) mark(env, c.more, tx, ty + (W.title.h + W.gap * 0.7) * ts, w * 0.8 * ts * Math.cos(a), W.more.h * ts);
      }
    }
  });
  const now = mod(Math.round(pos), 4);
  const card = cards.length === 3 && now === 3 ? { title: env.scene.headline || "…", more: "" } : cards[now % cards.length];
  if (env.play && lt >= 0.9) {
    const x0 = wide ? eye.cx - areaW / 2 : box.x;
    const side = areaW * 0.22;
    const y = box.y + top;
    touch(env, "turn", 1, [card.title, card.more].filter(Boolean).join(". "), x0 + side, y, areaW - side * 2, room);
    touch(env, "turn", -1, env.bn ? "আগের দিক" : "The side before", x0, y, side, room);
    touch(env, "turn", 1, env.bn ? "পরের দিক" : "The next side", x0 + areaW - side, y, side, room);
  }
}

export const SPACE_LAYOUTS = {
  wheel,
  "gift-box": giftBoxes,
  carousel,
  cube,
} satisfies Partial<Record<LayoutKind, (env: Env) => void>>;
