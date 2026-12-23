"use client";
import { Check, X } from "lucide-react";
import type { StepId } from "@/lib/ai/pipeline";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { run, useRun } from "@/lib/studio/run";
import { Button, Spinner, cx } from "../ui";

/** What happens while the scenes are being made. */
export function RunView({ project: p }: { project: VideoProject }) {
  const { L, N } = useLang();
  const job = useRun();
  const g = (s: StepId) => job.progress[s];
  const parts = g("design")?.total ?? 1;
  const steps: { id: StepId; text: string; show: boolean }[] = [
    { id: "prepare", text: p.audioId ? L("Reading your recording", "রেকর্ডিং পড়া হচ্ছে") : L("Reading your script", "স্ক্রিপ্ট পড়া হচ্ছে"), show: true },
    {
      id: "listen",
      text: g("listen") ? L(`Aligning audio with script: chunk ${Math.min(g("listen")!.done + 1, g("listen")!.total)} of ${g("listen")!.total}...`, `অডিওর সঙ্গে স্ক্রিপ্ট মেলানো হচ্ছে: ${N(g("listen")!.total)} অংশের ${N(Math.min(g("listen")!.done + 1, g("listen")!.total))} নম্বর...`) : L("Listening to your voice", "আপনার কণ্ঠ শোনা হচ্ছে"),
      show: !!p.audioId && (job.kind === "ai" || !!g("listen")),
    },
    { id: "align", text: L("Matching every word to your script", "প্রতিটি শব্দ স্ক্রিপ্টের সঙ্গে মেলানো হচ্ছে"), show: true },
    { id: "design", text: parts > 1 ? L(`Designing scenes: part ${Math.min((g("design")?.done ?? 0) + 1, parts)} of ${parts}`, `দৃশ্য সাজানো হচ্ছে: ${N(parts)} অংশের ${N(Math.min((g("design")?.done ?? 0) + 1, parts))} নম্বর`) : L("Designing scenes", "দৃশ্য সাজানো হচ্ছে"), show: job.kind === "ai" },
    { id: "check", text: L("Checking layouts and timing", "লেআউট ও সময় যাচাই হচ্ছে"), show: job.kind === "ai" },
  ];
  const shown = steps.filter((s) => s.show);
  const at = shown.findIndex((s) => s.id === job.current);
  const now = g(job.current ?? "prepare");
  const share = (Math.max(0, at) + (now && now.total ? now.done / now.total : 0)) / shown.length;
  // The script itself fills up with light as the work goes on.
  const words = p.script.trim().split(/\s+/).slice(0, 70);
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 pt-10 pb-16 sm:px-6 lg:px-9">
      <p lang={p.language} aria-hidden className="big max-h-[46vh] overflow-hidden text-[clamp(30px,4.6vw,66px)] leading-[1.08]!">
        {words.map((w, i) => (
          <span key={i} className={cx("transition-colors duration-700", i / words.length < share ? "text-lime" : "text-line-2")}>
            {w}{" "}
          </span>
        ))}
      </p>
      <div className="mt-10 flex flex-wrap items-start justify-between gap-8" aria-live="polite">
        <ul className="space-y-2.5">
          {shown.map((s, i) => (
            <li key={s.id} className={cx("flex items-center gap-3 text-[17px]", i > at ? "text-moss" : i === at ? "font-[600] text-fog" : "text-mist")}>
              <span className="grid h-5 w-5 place-items-center">{i < at ? <Check size={18} strokeWidth={3} className="text-lime" aria-hidden /> : i === at ? <Spinner /> : null}</span>
              {s.text}
            </li>
          ))}
        </ul>
        <Button icon={X} onClick={() => run.cancel()}>
          {L("Cancel", "বাতিল")}
        </Button>
      </div>
    </div>
  );
}
