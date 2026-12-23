"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import type { Region } from "@/lib/renderer/env";
import { ensureFonts } from "@/lib/renderer/fonts";
import { renderFrame, sceneAt } from "@/lib/renderer/renderFrame";
import { DIMENSIONS, type Scene, type VideoProject } from "@/lib/schema";
import { bench, fieldOf, useBench, type BenchTab } from "@/lib/studio/bench";
import { player, usePlayer } from "@/lib/studio/player";
import { useStudio } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { cx } from "../ui";

interface Spot extends Region {
  field: string;
  tab: BenchTab;
}
/** Where some drawn words can be changed. */
function spotOf(scene: Scene, g: Region): Spot | null {
  if (g.of) return { ...g, ...(g.of === "handle" ? { field: "handle", tab: "look" } : { field: "script", tab: "captions" }) };
  const field = fieldOf(scene, g.raw);
  return field ? { ...g, field, tab: "scene" } : null;
}

/**
 * The big preview. It draws with the same function as the exporter, at the time the audio clock
 * reports. While editing, words light up under the pointer, and a click opens their field. Until
 * somebody has done that once, all words that can be changed are marked. `quiet` leaves the marks out.
 */
export function Stage({ project, safeZones, editable, quiet, className }: { project: VideoProject; safeZones?: boolean; editable?: boolean; quiet?: boolean; className?: string }) {
  const { L } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const regions = useRef<Region[]>([]);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [fontsFor, setFontsFor] = useState("");
  const [spot, setSpot] = useState<Spot | null>(null);
  const [failed, setFailed] = useState(false);
  const [marks, setMarks] = useState<Spot[]>([]);
  const show = useBench((b) => !b.knows) && !!editable && !quiet;
  const images = useProjectImages(project);
  const { w: W, h: H } = DIMENSIONS[project.aspect];
  const k = Math.min(room.w / W, room.h / H) || 0;

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let live = true;
    void ensureFonts(project.themeId).then(() => live && setFontsFor(project.themeId));
    return () => {
      live = false;
    };
  }, [project.themeId]);

  const first = project.scenes[0];
  const poster = first ? Math.min(2, (first.end - first.start) * 0.75) : 0;
  useEffect(() => {
    const el = ref.current;
    if (!el || !k || fontsFor !== project.themeId) return;
    const px = Math.min(W, Math.round(W * k * Math.min(2, window.devicePixelRatio || 1)));
    const py = Math.round((px * H) / W);
    if (el.width !== px || el.height !== py) {
      el.width = px;
      el.height = py;
    }
    const ctx = el.getContext("2d")!;
    const theme = getTheme(project.themeId);
    let bad = false;
    let was = "";
    const draw = () => {
      const { time, untouched, playing } = usePlayer.getState();
      ctx.setTransform(px / W, 0, 0, px / W, 0, 0);
      try {
        renderFrame(ctx, project, theme, untouched ? poster : time, { images, safeZones, regions: editable ? regions.current : undefined });
        if (bad) setFailed((bad = false));
        if (show) {
          const scene = project.scenes[sceneAt(project.scenes, untouched ? poster : time)];
          const spots = playing || !scene ? [] : regions.current.flatMap((g) => spotOf(scene, g) ?? []);
          const key = spots.map((g) => `${Math.round(g.x)},${Math.round(g.y)},${Math.round(g.w)}`).join();
          if (key !== was) setMarks(spots);
          was = key;
        }
      } catch (e) {
        // A frame that cannot be drawn says so. It must not close the editor.
        if (!bad) console.error("This frame could not be drawn.", e);
        setFailed((bad = true));
      }
    };
    draw();
    return usePlayer.subscribe((s, last) => {
      if (s.time !== last.time || s.untouched !== last.untouched || (show && s.playing !== last.playing)) draw();
    });
  }, [project, k, W, H, fontsFor, images, safeZones, editable, poster, show]);

  const find = (e: PointerEvent | React.MouseEvent): Spot | null => {
    const { time, untouched, playing } = usePlayer.getState();
    if (!editable || playing || !ref.current) return null;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / k;
    const y = (e.clientY - r.top) / k;
    const scene = project.scenes[sceneAt(project.scenes, untouched ? poster : time)];
    if (!scene) return null;
    // Words drawn last lie on top.
    for (const g of [...regions.current].reverse()) {
      if (x < g.x - 14 || x > g.x + g.w + 14 || y < g.y - 10 || y > g.y + g.h + 10) continue;
      const s = spotOf(scene, g);
      if (s) return s;
    }
    return null;
  };
  const over = (e: PointerEvent) => {
    const s = find(e);
    if (s?.raw !== spot?.raw || s?.x !== spot?.x || s?.y !== spot?.y) setSpot(s);
  };

  return (
    <div ref={box} className={cx("relative grid min-h-0 min-w-0 place-items-center", className)}>
      <div data-tour={editable ? "stage" : undefined} className="relative" style={{ width: Math.floor(W * k), height: Math.floor(H * k) }} onPointerMove={over} onPointerLeave={() => setSpot(null)}>
        <canvas
          ref={ref}
          role="img"
          aria-label={editable ? L("Video preview. Click words to edit them, or anywhere else to play or pause.", "ভিডিও প্রিভিউ। বদলাতে লেখায় ক্লিক করুন, চালাতে বা থামাতে অন্য কোথাও।") : L("Video preview. Click to play or pause.", "ভিডিও প্রিভিউ। চালাতে বা থামাতে ক্লিক করুন।")}
          onClick={(e) => {
            const s = find(e);
            if (!s) return player.toggle();
            const { time, untouched } = usePlayer.getState();
            const scene = project.scenes[sceneAt(project.scenes, untouched ? poster : time)];
            useStudio.getState().select(scene.id);
            bench.edit(s.field, s.tab, s.of === "captions" ? s.raw : undefined);
            bench.learned();
          }}
          className={cx("block h-full w-full rounded-[3px_3px_14px_14px] shadow-2xl shadow-black/40", spot ? "cursor-text" : "cursor-pointer")}
          style={{ background: getTheme(project.themeId).background.stops[0].color }}
        />
        {show
          ? marks.map((m, i) => <span key={i} aria-hidden className="pointer-events-none absolute animate-[beckon_2.4s_ease-in-out_infinite] rounded-[3px_3px_9px_9px] border-2 border-dashed border-lime shadow-[0_0_0_1.5px_#041e19]" style={{ left: m.x * k - 6, top: m.y * k - 4, width: m.w * k + 12, height: m.h * k + 8 }} />)
          : null}
        {spot ? (
          <span aria-hidden className="pointer-events-none absolute rounded-[3px_3px_9px_9px] border-2 border-lime shadow-[0_0_0_1.5px_#041e19]" style={{ left: spot.x * k - 7, top: spot.y * k - 5, width: spot.w * k + 14, height: spot.h * k + 10 }} />
        ) : null}
        {failed ? <p role="alert" className="absolute inset-x-3 bottom-3 rounded-[4px_4px_12px_12px] bg-coral px-4 py-2.5 text-[14.500px] text-ink">{L("This frame could not be drawn. Try another theme or scene type. Your work is safe.", "এই ফ্রেমটি আঁকা যায়নি। অন্য থিম বা দৃশ্যের ধরন দিয়ে দেখুন। আপনার কাজ ঠিক আছে।")}</p> : null}
      </div>
    </div>
  );
}
