"use client";
import { useLang } from "@/lib/i18n";
import { ASPECT_INFO } from "@/lib/labels";
import { ASPECTS, type Aspect } from "@/lib/schema";
import { cx } from "../ui";

const DRAWN: Record<Aspect, string> = { "9:16": "h-8 w-[18px]", "16:9": "h-[18px] w-8", "1:1": "h-[26px] w-[26px]" };

/** The shape of the video, drawn, with the place it is for. Nobody has to know what 9:16 means. */
export function Shapes({ value, onPick, many, tight }: { value: Aspect[]; onPick: (a: Aspect) => void; many?: boolean; tight?: boolean }) {
  const { L, N, lang } = useLang();
  return (
    <div role={many ? "group" : "radiogroup"} aria-label={L("Shape", "আকার")} className="grid grid-cols-3 gap-2">
      {ASPECTS.map((a) => {
        const on = value.includes(a);
        const { shape } = ASPECT_INFO[a];
        return (
          <button key={a} type="button" role={many ? "checkbox" : "radio"} aria-checked={on} title={`${N(a)}, ${N(ASPECT_INFO[a].size)}`} onClick={() => onPick(a)} className={cx("flex cursor-pointer items-center text-left transition-colors", tight ? "flex-col gap-1.5 rounded-[4px_4px_13px_13px] px-1 py-2.5 text-center" : "gap-3.5 rounded-[4px_4px_16px_16px] px-4 py-3.5 max-sm:flex-col max-sm:gap-2 max-sm:px-1.5 max-sm:text-center", on ? "on-lime bg-lime text-ink" : tight ? "bg-ink-deep text-mist hover:bg-card-2 hover:text-fog" : "bg-card text-mist hover:bg-card-2 hover:text-fog")}>
            <span className="grid h-8 w-8 shrink-0 place-items-center">
              <span aria-hidden className={cx("rounded-[2px_2px_5px_5px] border-[2.5px] border-current", DRAWN[a])} />
            </span>
            <span className="min-w-0">
              <span className={cx("block font-[650]", tight ? "text-[14.500px]" : "text-[16px]")}>{shape[lang]}</span>
              <span className={cx("block text-[13px] leading-tight", on ? "text-ink/75" : "text-moss")}>{ASPECT_INFO[a][lang]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
