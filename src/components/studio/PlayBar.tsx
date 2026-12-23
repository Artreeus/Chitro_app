"use client";
import { Pause, Play } from "lucide-react";
import { clock } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { player, usePlayer } from "@/lib/studio/player";
import { IconButton, cx } from "../ui";

export function PlayBar({ project, className }: { project: VideoProject; className?: string }) {
  const { L, N } = useLang();
  const { time, playing } = usePlayer();
  return (
    <div className={cx("flex items-center gap-3", className)}>
      <IconButton icon={playing ? Pause : Play} label={playing ? L("Pause", "থামান") : L("Play", "চালান")} className="bg-card-2" onClick={() => player.toggle()} />
      <input type="range" aria-label={L("Position", "অবস্থান")} className="min-w-0 flex-1 cursor-pointer" min={0} max={project.duration} step={0.01} value={Math.min(time, project.duration)} onChange={(e) => player.seek(Number(e.target.value))} />
      <span className="text-[14px] text-mist tabular-nums">
        {N(clock(time))} / {N(clock(project.duration))}
      </span>
    </div>
  );
}
