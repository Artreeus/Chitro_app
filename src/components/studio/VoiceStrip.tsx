"use client";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Transport } from "@/lib/audio/transport";
import { clock } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { IconButton } from "../ui";

export function drawBars(canvas: HTMLCanvasElement, envelope: number[], done: number, on = "#e2f46c", off = "#2f6b5c"): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const n = Math.max(1, Math.floor(w / 4));
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i / n) * envelope.length);
    const b = Math.max(a + 1, Math.floor(((i + 1) / n) * envelope.length));
    let v = 0;
    for (let k = a; k < b; k++) v = Math.max(v, envelope[k] ?? 0);
    const bar = Math.max(2, v * (h - 4));
    ctx.fillStyle = i / n < done ? on : off;
    ctx.fillRect(i * 4, (h - bar) / 2, 2.5, bar);
  }
}

/** Listen back to a recording. Click the wave to jump. */
export function VoiceStrip({ load, envelope, duration }: { load: () => Promise<AudioBuffer | null>; envelope: number[]; duration: number }) {
  const { L, N } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [transport] = useState(() => new Transport());
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    let live = true;
    transport.duration = duration;
    void load().then((b) => live && transport.setBuffer(b, duration), () => {});
    return () => {
      live = false;
      transport.pause();
    };
  }, [load, duration, transport]);

  useEffect(() => () => transport.dispose(), [transport]);

  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function tick() {
      setTime(transport.time);
      if (transport.time >= duration - 0.02) {
        transport.pause();
        setPlaying(false);
      } else id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, duration, transport]);

  useEffect(() => {
    const el = canvas.current!;
    const paint = () => drawBars(el, envelope, duration ? time / duration : 0);
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [envelope, time, duration]);

  return (
    <div className="flex items-center gap-3">
      <IconButton
        icon={playing ? Pause : Play}
        label={playing ? L("Pause", "থামান") : L("Play recording", "রেকর্ডিং চালান")}
        className="bg-card-2"
        onClick={() => {
          if (playing) transport.pause();
          else void transport.play();
          setPlaying(!playing);
        }}
      />
      <canvas
        ref={canvas}
        className="h-18 min-w-0 flex-1 cursor-pointer"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          transport.seek(((e.clientX - r.left) / r.width) * duration);
          setTime(transport.time);
        }}
      />
      <span className="text-[14px] text-mist tabular-nums">
        {N(clock(time))} / {N(clock(duration))}
      </span>
    </div>
  );
}
