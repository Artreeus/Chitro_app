"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadProjectImages } from "@/lib/images";
import { useLang } from "@/lib/i18n";
import type { Mounted } from "@/lib/play/mount";
import { ensureFonts } from "@/lib/renderer/fonts";
import { DIMENSIONS, type VideoProject } from "@/lib/schema";
import { restingTime } from "@/lib/stills";
import { getTheme } from "@/lib/themes/registry";
import { Spinner, useDialog } from "../ui";
import { LiveCanvas } from "./LiveCanvas";

/** The interactive player, exactly as an exported page has it. */
export function PlayFrame({ project, onClose, autoplay, className, still }: { project: VideoProject; onClose?: () => void; autoplay?: boolean; className?: string; still?: string }) {
  const { L } = useLang();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [up, setUp] = useState<VideoProject | null>(null);
  // The picture the player itself begins with. It stands there while the player and its music are made ready.
  const first = useMemo(() => ({ ...project, options: { ...project.options, captions: false } }), [project]);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    let live = true;
    let player: Mounted | null = null;
    let free = () => {};
    void (async () => {
      try {
        const [{ mountPlayer }, { soundUrls }, images] = await Promise.all([import("@/lib/play/mount"), import("@/lib/export/page"), loadProjectImages(project), ensureFonts(project.themeId)]);
        // Music takes a moment to make. Nobody has to wait for it, but a recorded voice is there from the first word.
        const early = project.audioId ? await soundUrls(project) : null;
        if (!live || !host.current) return early?.free();
        if (early) free = early.free;
        player = mountPlayer(host.current, { project, images, voice: early?.voice, music: early?.music, musicVolume: early?.volume, autoplay, onClose: close.current ? () => close.current?.() : undefined });
        setUp(project);
        if (early) return;
        const late = await soundUrls(project);
        if (!live) return late.free();
        free = late.free;
        player.sound(late);
      } catch (e) {
        console.error(e);
        // Without its music the video still plays.
        if (live && !player) setFailed(true);
      }
    })();
    return () => {
      live = false;
      player?.destroy();
      free();
    };
  }, [project, autoplay]);
  const { w, h } = DIMENSIONS[project.aspect];
  return (
    <div ref={host} className={className} style={{ position: "relative", aspectRatio: className?.includes("inset-0") ? undefined : `${w} / ${h}`, background: getTheme(project.themeId).background.stops[0].color }}>
      {up !== project && !failed && !autoplay ? (
        <div className="absolute inset-0 [container-type:size]">
          <LiveCanvas project={first} motion="still" still={still} poster={restingTime(project)} label="" className="absolute inset-0 h-full w-full" />
          <span role="status" className="absolute bottom-[9%] left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-white px-[1.3em] py-[.8em] text-[clamp(14px,4.2cqh,18px)] leading-[1.35] font-[600] whitespace-nowrap text-ink"><Spinner /> {L("Getting it ready", "তৈরি হচ্ছে")}</span>
        </div>
      ) : null}
      {failed ? <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center">{L("This video could not start. Reload the page and try again.", "ভিডিওটি চালু করা যায়নি। পেজ রিলোড করে আবার চেষ্টা করুন।")}</p> : null}
    </div>
  );
}

/** Plays a video over the whole window. */
export function PlayFull({ project, onClose }: { project: VideoProject; onClose: () => void }) {
  const { L } = useLang();
  const ref = useDialog(true, onClose);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L("Play the interactive video", "ইন্টার‍্যাক্টিভ ভিডিও চালান")} className="covers fixed inset-0 z-[65] bg-ink-deep outline-none">
      <PlayFrame project={project} onClose={onClose} autoplay className="absolute! inset-0 h-full w-full" />
    </div>
  );
}
