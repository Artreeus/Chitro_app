"use client";
import { ArrowRight, ArrowUp, MousePointerClick, Pause, Play, Scissors, SkipBack, SkipForward, Smartphone, Timer, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { clock } from "@/lib/format";
import { useMedia } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { bench, useBench } from "@/lib/studio/bench";
import { player, usePlayer } from "@/lib/studio/player";
import { splitScene, useStudio } from "@/lib/studio/store";
import { Button, IconButton, Spinner, cx, toast } from "../ui";
import { Foot, hung } from "./Foot";
import { Inspector } from "./Inspector";
import { SceneActions, SceneStrip, dropScene } from "./SceneStrip";
import { Stage } from "./Stage";
import { Timeline } from "./Timeline";

function step(dir: -1 | 1): void {
  const { project, select } = useStudio.getState();
  if (!project) return;
  const t = usePlayer.getState().time;
  const i = project.scenes.findLastIndex((s) => t >= s.start - 0.01);
  // Like a music player: back goes to the start of this scene first.
  const to = dir > 0 ? i + 1 : t - (project.scenes[i]?.start ?? 0) > 1.7 ? i : i - 1;
  const s = project.scenes[Math.max(0, Math.min(project.scenes.length - 1, to))];
  if (!s) return;
  player.show(s);
  select(s.id);
}

/**
 * Step 4: the picture, everything about the chosen scene beside it, and the scenes in a row below.
 * The exact timeline is one click away and stays if you like it.
 */
export function StepEdit({ project: p, onBack, onNext }: { project: VideoProject; onBack: () => void; onNext: () => void }) {
  const { L, N } = useLang();
  const { update, select, undo, redo } = useStudio();
  const exact = useBench((b) => b.exact);
  const [safe, setSafe] = useState(false);
  const [zoom, setZoom] = useState(1);
  const picture = useRef<HTMLDivElement>(null);

  const split = () => {
    const r = splitScene(p.scenes, usePlayer.getState().time);
    if (!r) return toast(L("Too close to the edge of the scene. Move the red line further in, then split.", "দৃশ্যের কিনারার খুব কাছে। লাল দাগটি একটু ভেতরে সরিয়ে তারপর ভাগ করুন।"));
    update({ scenes: r.scenes });
    select(r.id);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.closest('input:not([type="range"]):not([type="color"]), textarea, select, [contenteditable]');
      const mod = e.ctrlKey || e.metaKey;
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      if (mod && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
        return;
      }
      if (typing || mod || e.altKey) return;
      const t = usePlayer.getState().time;
      if (e.code === "Space") player.toggle();
      else if (e.key === "ArrowLeft") player.seek(t - (e.shiftKey ? 1 : 1 / 30));
      else if (e.key === "ArrowRight") player.seek(t + (e.shiftKey ? 1 : 1 / 30));
      else if (e.key === "Home") player.seek(0);
      else if (e.key === "[") step(-1);
      else if (e.key === "]") step(1);
      else if (e.key.toLowerCase() === "s") split();
      else if (e.key === "Delete" || e.key === "Backspace") dropScene(L);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div className="flex flex-1 flex-col lg:h-full">
      <div className="flex flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_410px] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-6 lg:gap-y-3 lg:px-9 lg:pb-2">
        <div ref={picture} className="flex min-h-0 flex-col max-lg:h-[58svh]">
          <div className="flex min-h-0 flex-1 flex-col"><Stage project={p} safeZones={safe && exact} editable className="flex-1" /></div>
          <Hint />
          <Transport duration={p.duration} />
        </div>
        <div data-tour="inspector" className="min-h-0 max-lg:order-3 lg:flex lg:flex-col lg:[&>*]:min-h-0 lg:[&>*]:flex-1">
          <Inspector project={p} />
        </div>
        <div data-tour="timeline" className="min-w-0 lg:col-span-2">
          {exact ? <Timeline project={p} zoom={zoom} /> : <SceneStrip project={p} />}
          <div className="mt-1 -ml-2.5 flex flex-wrap items-center">
            {exact ? (
              <>
                <Button size="sm" tone="ghost" icon={Scissors} onClick={split}>{L("Split here", "এখানে ভাগ করুন")}</Button>
                <Button size="sm" tone="ghost" icon={Trash2} disabled={p.scenes.length < 2} onClick={() => dropScene(L)}>{L("Delete scene", "দৃশ্য মুছুন")}</Button>
                {p.aspect === "9:16" ? (
                  <Button size="sm" tone="ghost" icon={Smartphone} aria-pressed={safe} className={safe ? "text-lime!" : ""} title={L("Shows what the buttons of Reels, Shorts and TikTok will cover", "Reels, Shorts আর TikTok-এর বোতাম কোথায় ঢেকে দেবে তা দেখায়")} onClick={() => setSafe(!safe)}>
                    {L("App buttons", "অ্যাপের বোতাম")}
                  </Button>
                ) : null}
                <IconButton icon={ZoomOut} size={17} label={L("Zoom out", "ছোট করুন")} disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom / 1.6))} />
                <span className="w-11 text-center text-[13px] text-moss tabular-nums">{N(Math.round(zoom * 100))}%</span>
                <IconButton icon={ZoomIn} size={17} label={L("Zoom in", "বড় করুন")} disabled={zoom > 14} onClick={() => setZoom(zoom * 1.6)} />
              </>
            ) : (
              <SceneActions project={p} />
            )}
            <Button size="sm" tone="ghost" icon={Timer} aria-pressed={exact} className={cx("ml-auto", exact && "text-lime!")} title={L("A timeline with your voice, to set the seconds by hand", "কণ্ঠসহ টাইমলাইন, হাতে সেকেন্ড ঠিক করার জন্য")} onClick={() => bench.exact(!exact)}>
              {exact ? L("Back to simple view", "সহজ ভিউতে ফিরুন") : L("Exact timing", "নিখুঁত সময়")}
            </Button>
          </div>
        </div>
      </div>
      <Peek project={p} watch={picture} />
      <Foot onBack={onBack}>
        <Button tone="primary" size="lg" className={hung} onClick={onNext}>
          {L("Next: download", "এরপর: ডাউনলোড")} <ArrowRight size={20} aria-hidden />
        </Button>
      </Foot>
    </div>
  );
}

/** Says the one thing to know here, until it has been done once. */
function Hint() {
  const { L } = useLang();
  const knows = useBench((b) => b.knows);
  const touch = useMedia("(hover: none)");
  if (knows) return null;
  return (
    <p className="mt-3 flex items-center justify-center gap-2 text-center text-[15.500px] font-[560] text-lime">
      <MousePointerClick size={18} aria-hidden className="shrink-0" />
      {touch ? L("Tap any words above to change them", "ওপরের যেকোনো লেখায় চাপ দিয়ে বদলান") : L("Click any words in the picture to change them", "ছবির যেকোনো লেখায় ক্লিক করে বদলান")}
    </p>
  );
}

function Transport({ duration }: { duration: number }) {
  const { L, N } = useLang();
  const playing = usePlayer((s) => s.playing);
  const mixing = usePlayer((s) => s.mixing);
  const time = usePlayer((s) => Math.floor(s.time * 10) / 10);
  return (
    <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center">
      <span className="flex items-center gap-2 text-[14px] text-moss">{mixing ? <><Spinner /> <span className="max-sm:sr-only">{L("Getting the sound ready", "শব্দ তৈরি হচ্ছে")}</span></> : null}</span>
      <span className="flex items-center gap-1">
        <IconButton icon={SkipBack} label={L("Previous scene", "আগের দৃশ্য")} onClick={() => step(-1)} />
        <IconButton icon={playing ? Pause : Play} size={24} label={playing ? L("Pause", "থামান") : L("Play", "চালান")} className="mx-1 h-12! w-14! bg-lime text-ink! hover:bg-[#f0fb9b]!" onClick={() => player.toggle()} />
        <IconButton icon={SkipForward} label={L("Next scene", "পরের দৃশ্য")} onClick={() => step(1)} />
      </span>
      <span className="ml-2 text-[15px] whitespace-nowrap text-mist tabular-nums max-[360px]:text-[13.500px] sm:ml-3">
        <span className="text-fog">{N(clock(time))}</span> / {N(clock(duration))}
      </span>
    </div>
  );
}

/**
 * On a phone the fields are further down the page than the picture. Once the picture has scrolled
 * away, a small one stays at the top, so every change can be seen while it is typed.
 */
function Peek({ project: p, watch }: { project: VideoProject; watch: RefObject<HTMLDivElement | null> }) {
  const { L } = useLang();
  const wide = useMedia("(min-width: 1024px)");
  const playing = usePlayer((s) => s.playing);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const el = watch.current;
    if (!el || wide) return;
    const io = new IntersectionObserver(([e]) => setGone(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-260px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [watch, wide]);
  if (wide || !gone) return null;
  return (
    <div className="fixed inset-x-0 top-[calc(var(--head)+var(--steps))] z-20 grid animate-[let-down_.3s_var(--ease-soft)] origin-top grid-cols-[1fr_auto_1fr] items-center gap-3 border-b-[5px] border-line-2 bg-ink px-3 py-2">
      <IconButton icon={playing ? Pause : Play} label={playing ? L("Pause", "থামান") : L("Play", "চালান")} className="justify-self-end bg-card-2" onClick={() => player.toggle()} />
      <Stage project={p} editable quiet className={cx("h-[min(23svh,190px)]", p.aspect === "16:9" ? "w-[56vw]" : p.aspect === "1:1" ? "w-[min(23svh,190px)]" : "w-[min(13svh,107px)]")} />
      <IconButton icon={ArrowUp} label={L("Back to the big picture", "বড় ছবিতে ফিরুন")} className="justify-self-start bg-card-2" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
    </div>
  );
}
