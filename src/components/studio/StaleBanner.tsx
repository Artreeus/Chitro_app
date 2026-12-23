"use client";
import { RefreshCw } from "lucide-react";
import { timingIsFresh } from "@/lib/ai/pipeline";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { run, useRun } from "@/lib/studio/run";
import { Button } from "../ui";

/** Shown when the voice or script changed after the scenes were made. */
export function StaleBanner({ project: p }: { project: VideoProject }) {
  const { L } = useLang();
  const { running } = useRun();
  if (!p.scenes.length || timingIsFresh(p)) return null;
  return (
    <div className="on-lime flex flex-wrap items-center gap-x-5 gap-y-2 bg-lime px-4 py-2.5 text-[15px] text-ink sm:px-6">
      <span className="min-w-52 flex-1">{L("You changed the words or the voice. Update the video, so that captions and scenes follow them again.", "আপনি কথা বা কণ্ঠ বদলেছেন। ভিডিও আপডেট করুন, যাতে ক্যাপশন ও দৃশ্য আবার মিলে যায়।")}</span>
      <Button tone="ink" size="sm" icon={RefreshCw} busy={running} onClick={() => void run.retime()}>
        {L("Update the video", "ভিডিও আপডেট করুন")}
      </Button>
    </div>
  );
}
