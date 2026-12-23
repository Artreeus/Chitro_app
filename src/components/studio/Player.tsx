"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Play } from "lucide-react";
import { useRef } from "react";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { player, usePlayer } from "@/lib/studio/player";
import { cx } from "../ui";
import { PlayBar } from "./PlayBar";
import { Stage } from "./Stage";

/** The finished video. Until it has been played once, one large button hangs where the play bar comes later. */
export function Player({ project: p, className }: { project: VideoProject; className?: string }) {
  const { L } = useLang();
  const waiting = usePlayer((s) => s.untouched && !s.playing);
  const bar = useRef<HTMLDivElement>(null);
  const begin = () => {
    player.play();
    // The large button leaves, so the keyboard moves on to the small one.
    setTimeout(() => bar.current?.querySelector("button")?.focus({ preventScroll: true }), 60);
  };
  const wide = p.aspect === "16:9";
  return (
    <div className={className}>
      <Stage project={p} className={wide ? "aspect-video max-h-[min(56svh,560px)] w-full" : "h-[min(56svh,560px)] max-sm:h-[min(100svh-362px,560px)]"} />
      <div ref={bar} className={cx("relative mx-auto mt-2 flex h-[54px] items-center justify-center", wide ? "" : "max-w-md")}>
        {waiting ? null : <PlayBar project={p} className="w-full" />}
        <AnimatePresence initial={false}>
          {waiting ? (
            <motion.button type="button" onClick={begin} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 26 }} style={{ transformOrigin: "50% 0" }} className="on-lime group absolute inset-y-0 flex w-[min(100%,280px)] cursor-pointer items-center justify-center gap-2.5 rounded-[4px_4px_20px_20px] bg-lime text-[18px] font-[680] text-ink">
              <Play size={22} fill="currentColor" className="transition-transform duration-300 ease-(--ease-spring) group-hover:scale-125" aria-hidden /> {L("Play", "চালান")}
            </motion.button>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
