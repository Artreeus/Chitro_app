"use client";
import { useRun } from "@/lib/studio/run";
import { useExporter } from "@/lib/studio/exporter";
import { useLang } from "@/lib/i18n";
import { cx } from "../ui";

/**
 * The matra: the line that the whole app hangs from. While something is being made it empties and
 * fills up again, so progress stays in sight on every page.
 */
export function Line() {
  const { L } = useLang();
  const ex = useExporter();
  const job = useRun();
  let share: number | null = null;
  if (ex.running) {
    const parts = ex.items.map((x) => (x.state === "done" ? 1 : x.progress ? x.progress.frame / Math.max(1, x.progress.frames) : 0));
    share = parts.reduce((a, b) => a + b, 0) / Math.max(1, parts.length);
  } else if (job.running && job.kind !== "script") {
    const order = ["prepare", "listen", "align", "design", "check"] as const;
    const at = Math.max(0, order.indexOf(job.current ?? "prepare"));
    const g = job.current ? job.progress[job.current] : undefined;
    share = (at + (g?.total ? g.done / g.total : 0.3)) / order.length;
  }
  const busy = share !== null;
  return (
    <div className="relative h-[6px]" role={busy ? "progressbar" : undefined} aria-label={busy ? L("Progress", "অগ্রগতি") : undefined} aria-valuenow={busy ? Math.round(share! * 100) : undefined}>
      <div className={cx("absolute inset-0 bg-line-2 transition-opacity duration-300", !busy && "opacity-0")} />
      <div className="absolute inset-0 origin-left animate-[draw-line_.9s_var(--ease-soft)]">
        <div className={cx("h-full origin-left bg-lime transition-transform duration-500 ease-(--ease-soft)", busy && "animate-[breathe_1.6s_infinite]")} style={{ transform: `scaleX(${busy ? Math.max(0.015, share!) : 1})` }} />
      </div>
    </div>
  );
}
