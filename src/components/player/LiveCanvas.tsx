"use client";
import { useEffect, useRef, useState } from "react";
import { ensureFonts } from "@/lib/renderer/fonts";
import { renderFrame } from "@/lib/renderer/renderFrame";
import type { ImageMap } from "@/lib/renderer/env";
import { DIMENSIONS, type VideoProject } from "@/lib/schema";
import { stillUrl } from "@/lib/stills";
import { getTheme } from "@/lib/themes/registry";
import { useCalm } from "@/lib/ui/calm";

/* One shared clock drives every small preview, so a page of 40 costs one animation loop. The previews
   take turns within a few milliseconds a frame: with many on screen each moves a little less often,
   and scrolling stays smooth. When frames come late the share shrinks, down to one preview a frame. */
type Tick = (now: number) => boolean; // true when it drew something
const ticks = new Set<Tick>();
/** Still pictures that are waiting to be drawn. They go before everything that moves, so no preview stays an empty block. */
const stills = new Set<() => void>();
/** The same, for previews that are still below the edge of the window. */
const later = new Set<() => void>();
const MOST = 9;
let budget = MOST;
let before = 0;
let raf = 0;
/** The longest this device has needed for one still picture, in milliseconds. */
let strain = 0;
const TIRED = 400;
/** 3D previews that have a stand-in are prepared one after the other, with a pause for taps and clicks in between. */
let turn: Promise<unknown> = Promise.resolve();
function inTurn(f: () => unknown) {
  turn = turn.then(f).catch(() => undefined).then(() => new Promise((ok) => setTimeout(ok, 160)));
}
function loop(now: number) {
  budget = before && now - before > 26 ? Math.max(1, budget * 0.7) : Math.min(MOST, budget + 0.4);
  before = now;
  const until = performance.now() + budget;
  for (const f of [...stills, ...later]) {
    if (!stills.delete(f) && !later.delete(f)) continue;
    const from = performance.now();
    f();
    strain = Math.max(strain, performance.now() - from);
    if (performance.now() > until) break;
  }
  if (performance.now() <= until)
    for (const f of [...ticks]) {
      if (!ticks.has(f) || !f(now)) continue;
      // Whoever has just drawn goes to the back of the line.
      if (ticks.delete(f)) ticks.add(f);
      if (performance.now() > until) break;
    }
  raf = ticks.size || stills.size || later.size ? requestAnimationFrame(loop) : 0;
  if (!raf) before = 0;
}
function subscribe(f: Tick) {
  ticks.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    ticks.delete(f);
  };
}

function once(f: () => void, now: boolean) {
  const list = now ? stills : later;
  list.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    list.delete(f);
  };
}

const broken = new Set<string>();

interface Props {
  project: VideoProject;
  /** Moves on its own, only while hovered, or never. */
  motion?: "always" | "hover" | "still";
  /** The pointer is over something larger that this preview belongs to. */
  active?: boolean;
  /** The moment shown while still. */
  poster?: number;
  className?: string;
  label: string;
  images?: ImageMap;
  /** Name of a ready-made picture of the poster moment. It shows at once, and nothing is drawn until something has to move. */
  still?: string;
  /** Name of a ready-made picture that is only alike, with other words. It fills the place until the real one is drawn. */
  standIn?: string;
  /** Does not wait for its turn, and is drawn on a slow device too. */
  eager?: boolean;
  /** Part of the first screen, so its picture is asked for by the page itself. */
  first?: boolean;
}

export function LiveCanvas({ project, motion = "always", active = false, poster = 2.6, className, label, images, still, standIn, eager = false, first = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [over, setHover] = useState(false);
  const hover = over || active;
  const calm = useCalm();
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const last = useRef<{ project: VideoProject; images?: ImageMap } | null>(null);
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const [arrived, setArrived] = useState(first ? still : undefined);
  const [missing, setMissing] = useState<string>();
  const { w, h } = DIMENSIONS[project.aspect];
  const pic = still ?? standIn;

  useEffect(() => {
    if (!near || !pic || arrived === pic || missing === pic) return;
    const img = new Image();
    img.onload = () => setArrived(pic);
    img.onerror = () => setMissing(pic);
    img.src = stillUrl(pic);
    return () => {
      img.onload = img.onerror = null;
    };
  }, [near, pic, arrived, missing]);
  // With a picture to show, drawing waits until the preview is in sight and has to move.
  const covered = !!still && missing !== still;
  const wanted = !covered || (seen && (motion === "always" || hover));
  const waits = !!standIn && !eager && !hover && !!getTheme(project.themeId).type.solid;

  useEffect(() => {
    const el = ref.current!;
    // The first picture is drawn well before the preview scrolls into view. It moves only while it can be seen.
    const ahead = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1000px 600px", scrollMargin: "600px" } as IntersectionObserverInit);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "120px" });
    ahead.observe(el);
    const ro = new ResizeObserver(() => setWidth(Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
    io.observe(el);
    ro.observe(el);
    return () => {
      ahead.disconnect();
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || !wanted) return;
    let live = true;
    const prepare = () => ensureFonts(project.themeId).then(() => live && setReady(true));
    if (!waits) void prepare();
    // A slow phone would stand still for a second per 3D picture. There the stand-ins stay.
    else inTurn(() => (live && strain < TIRED ? prepare() : undefined));
    return () => {
      live = false;
    };
  }, [near, wanted, waits, project.themeId]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !near || !ready || !width) return;
    // Nothing drawn yet and nothing to move: the ready-made picture is enough.
    if (!wanted && !last.current) return;
    const px = Math.min(w, width);
    const tall = Math.round((px * h) / w);
    // Setting a size wipes the canvas. With new words in the same shape, the old picture stays until the new one is drawn.
    const same = last.current?.project === project && last.current.images === images;
    let blank = !last.current;
    if (el.width !== px || el.height !== tall) {
      blank = true;
      el.width = px;
      el.height = tall;
    }
    const ctx = el.getContext("2d")!;
    const theme = getTheme(project.themeId);
    const draw = (t: number) => {
      last.current = { project, images };
      ctx.setTransform(px / w, 0, 0, px / w, 0, 0);
      try {
        renderFrame(ctx, project, theme, t, { images });
      } catch (e) {
        // One broken preview must never take the page down with it.
        if (!broken.has(project.id)) console.error(`Preview of ${project.id} failed.`, e);
        broken.add(project.id);
      }
    };
    const run = motion === "always" ? !calm || hover : motion === "hover" && hover;
    const rest = Math.min(poster, project.duration);
    // Out of sight it needs a picture, but not the same one twice.
    if (!seen && same && !blank) return;
    if (!seen || !run) return once(() => draw(rest), seen);
    const off = blank ? once(() => draw(rest), true) : null;
    // A preview that always moves begins at its poster, not at the empty first moment. New words do come in from the start.
    let start = 0;
    let drawn = 0;
    const stop = subscribe((now) => {
      if (!start) start = now - (motion === "always" && (same || blank) ? rest * 1000 : 0);
      else if (now - drawn < 31) return false;
      drawn = now;
      draw(((now - start) / 1000) % (project.duration + 0.5));
      return true;
    });
    return () => {
      off?.();
      stop();
    };
  }, [near, seen, wanted, ready, width, project, motion, hover, calm, poster, images, w, h]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className={className}
      style={{ aspectRatio: `${w} / ${h}`, background: `${arrived && (arrived === pic || !pic) ? `url(${stillUrl(arrived)}) center / cover ` : ""}content-box ${getTheme(project.themeId).background.stops[0].color}` }}
    />
  );
}
