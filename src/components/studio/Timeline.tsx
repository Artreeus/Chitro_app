"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer } from "react";
import { Gamepad2 } from "lucide-react";
import { clock } from "@/lib/format";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { LAYOUT_INFO } from "@/lib/labels";
import { isInteractive } from "@/lib/play/state";
import type { VideoProject } from "@/lib/schema";
import { sceneClip } from "@/lib/studio/bench";
import { player, usePlayer } from "@/lib/studio/player";
import { moveCut, useStudio } from "@/lib/studio/store";
import { LiveCanvas } from "../player/LiveCanvas";
import { cx } from "../ui";
import { drawBars } from "./VoiceStrip";

const TICKS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120];
const PAD = 16;

export function Timeline({ project: p, zoom }: { project: VideoProject; zoom: number }) {
  const { L, N, lang } = useLang();
  const { selected, select, update } = useStudio();
  const images = useProjectImages(p);
  /** The playhead's scene glows a little, so your eye finds it. */
  const live = usePlayer((s) => p.scenes.findLast((x) => s.time >= x.start)?.id);
  const scroller = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLCanvasElement>(null);
  const [room, setRoom] = useState(800);
  const [view, setView] = useState({ from: 0, to: 1e9 });
  const [cut, setCut] = useState<number | null>(null);
  const dur = Math.max(0.1, p.duration);
  const width = Math.min(30000, Math.max(200, room - PAD * 2) * zoom);
  const pps = width / dur;
  const tick = TICKS.find((t) => t * pps >= 62) ?? 300;
  const chips = pps > 46;

  useEffect(() => {
    const el = scroller.current!;
    const look = () => setView({ from: el.scrollLeft - 200, to: el.scrollLeft + el.clientWidth + 200 });
    const ro = new ResizeObserver(() => {
      setRoom(el.clientWidth);
      look();
    });
    ro.observe(el);
    el.addEventListener("scroll", look, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", look);
    };
  }, []);

  useEffect(() => {
    const el = wave.current;
    if (el && p.envelope.length) drawBars(el, p.envelope, 0, "#e2f46c", "#3d8573");
  }, [p.envelope, width]);

  // The playhead moves without re-rendering the timeline.
  useEffect(() => {
    const place = (t: number, playing: boolean) => {
      const x = PAD + t * pps;
      if (head.current) head.current.style.transform = `translateX(${x}px)`;
      const el = scroller.current;
      if (playing && el && (x > el.scrollLeft + el.clientWidth - 60 || x < el.scrollLeft)) el.scrollLeft = x - 80;
    };
    const s = usePlayer.getState();
    place(s.time, false);
    return usePlayer.subscribe((n) => place(n.time, n.playing));
  }, [pps]);

  const timeAt = (clientX: number) => {
    const el = scroller.current!;
    return Math.max(0, Math.min(dur, (clientX - el.getBoundingClientRect().left + el.scrollLeft - PAD) / pps));
  };
  const scrub = {
    onPointerDown: (e: RPointer<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      player.seek(timeAt(e.clientX));
    },
    onPointerMove: (e: RPointer<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) player.seek(timeAt(e.clientX));
    },
  };
  /** Cuts stick to the start of a spoken word. Hold Alt for free movement. */
  const snap = (t: number, free: boolean) => {
    if (free) return t;
    let best = t;
    let gap = 9 / pps;
    for (const w of p.words) {
      const d = Math.abs(w.start - 0.05 - t);
      if (d < gap) {
        gap = d;
        best = Math.max(0, w.start - 0.05);
      }
    }
    return best;
  };
  const words = useMemo(() => (chips ? p.words.filter((w) => PAD + w.end * pps > view.from && PAD + w.start * pps < view.to) : []), [chips, p.words, pps, view]);

  return (
    <div ref={scroller} className="relative isolate overflow-x-auto overflow-y-hidden rounded-[0_0_16px_16px] border-t-[4px] border-line-2 bg-ink-deep select-none">
      <div className="relative" style={{ width: width + PAD * 2 }}>
        <div className="relative h-6 cursor-ew-resize touch-none" {...scrub}>
          {Array.from({ length: Math.floor(dur / tick) + 1 }, (_, i) => i * tick).map((t) => (
            <span key={t} className="pointer-events-none absolute top-0 h-2 border-l-2 border-line-2 pt-1.5 pl-1.5 text-[12px] leading-none text-moss tabular-nums" style={{ left: PAD + t * pps }}>
              {N(clock(t, tick < 1))}
            </span>
          ))}
        </div>
        <div className="relative h-11 cursor-ew-resize touch-none" {...scrub}>
          {p.envelope.length ? (
            <canvas ref={wave} className="pointer-events-none absolute inset-y-1" style={{ left: PAD, width, height: 36 }} />
          ) : (
            // Without a recording the words themselves mark the rhythm.
            p.words.map((w, i) => <span key={i} className="pointer-events-none absolute top-4 h-3 rounded-sm bg-line-2" style={{ left: PAD + w.start * pps, width: Math.max(1.5, (w.end - w.start) * pps - 1.5) }} />)
          )}
        </div>
        {chips ? (
          <div className="relative h-6 touch-none" {...scrub}>
            {words.map((w) => (
              <span key={w.start} lang={p.language} className="pointer-events-none absolute top-0 overflow-hidden rounded-[2px_2px_6px_6px] bg-card px-1 text-[12px] leading-5 whitespace-nowrap text-mist" style={{ left: PAD + w.start * pps, maxWidth: Math.max(14, (w.end - w.start) * pps + 6) }}>
                {w.text}
              </span>
            ))}
          </div>
        ) : null}
        <div className="relative mt-1 mb-3 h-[70px]">
          {p.scenes.map((s, i) => {
            const info = LAYOUT_INFO[s.layout];
            const on = s.id === selected;
            const w = (s.end - s.start) * pps;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                aria-label={L(`Scene ${i + 1}: ${s.headline || info.en}`, `দৃশ্য ${N(i + 1)}: ${s.headline || info.bn}`)}
                onClick={() => {
                  select(s.id);
                  const t = usePlayer.getState().time;
                  if (t < s.start || t >= s.end) player.show(s);
                }}
                className={cx("absolute top-0 flex h-full cursor-pointer overflow-hidden rounded-[3px_3px_11px_11px] text-left transition-[background-color,color]", on ? "bg-lime text-ink" : s.id === live ? "bg-line-2 text-fog" : "bg-card-2 text-fog hover:bg-line")}
                style={{ left: PAD + s.start * pps + 1.5, width: Math.max(4, w - 3) }}
              >
                {w > 30 ? <LiveCanvas project={sceneClip(p, i)} motion="still" images={images} label="" className={cx("pointer-events-none h-full shrink-0 border-2 border-transparent bg-clip-content", p.aspect === "16:9" && w < 150 && "w-full object-cover")} /> : null}
                {w > (p.aspect === "16:9" ? 190 : 110) ? (
                  <span className="min-w-0 flex-1 px-2 pt-2">
                    <span lang={p.language} className="block truncate text-[14px] leading-snug font-[560]">{s.headline || s.stat?.value || info[lang]}</span>
                    <span className={cx("flex items-center gap-1.5 text-[12.500px]", on ? "text-ink/70" : "text-moss")}>
                      {isInteractive(s) ? <Gamepad2 size={13} className="shrink-0" aria-hidden /> : null}
                      <span className="truncate">{info[lang]}</span>
                    </span>
                  </span>
                ) : null}
              </button>
            );
          })}
          {p.scenes.slice(1).map((s, k) => (
            <div
              key={`cut-${s.id}`}
              role="slider"
              tabIndex={0}
              aria-label={L(`Cut between scene ${k + 1} and ${k + 2}`, `দৃশ্য ${N(k + 1)} ও ${N(k + 2)} এর মাঝের কাট`)}
              aria-valuenow={s.start}
              aria-valuemin={p.scenes[k].start}
              aria-valuemax={s.end}
              className="group absolute -top-1 z-10 h-[calc(100%+8px)] w-3.5 -translate-x-1/2 cursor-col-resize touch-none"
              style={{ left: PAD + s.start * pps }}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                e.preventDefault();
                e.stopPropagation();
                const to = s.start + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 0.5 : 0.05);
                update((x) => ({ scenes: moveCut(x.scenes, k + 1, to) }), `cut${k}`);
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                player.pause();
                setCut(k);
              }}
              onPointerMove={(e) => {
                if (cut !== k || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const t = snap(timeAt(e.clientX), e.altKey);
                update((x) => ({ scenes: moveCut(x.scenes, k + 1, t) }), `cut${k}`);
                player.seek(t);
              }}
              onPointerUp={() => setCut(null)}
              onPointerCancel={() => setCut(null)}
            >
              <span className={cx("mx-auto block h-full w-[3px] rounded-full transition-colors", cut === k ? "bg-lime" : "bg-transparent group-hover:bg-lime/80 group-focus-visible:bg-lime")} />
            </div>
          ))}
        </div>
        <div ref={head} className="pointer-events-none absolute inset-y-0 left-0 z-20 w-0">
          <span className="absolute top-0 -left-[6px] h-3.5 w-3 rounded-b-md bg-coral" />
          <span className="absolute inset-y-0 -left-px w-0.5 bg-coral" />
        </div>
      </div>
    </div>
  );
}
