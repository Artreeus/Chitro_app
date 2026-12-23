"use client";
import { useEffect, type ReactNode } from "react";
import { useSway } from "@/lib/ui/sway";

/** Something came loose: a sign that hangs by one string, still swinging. */
export function Fallen({ sign, title, children, actions }: { sign: string; title: string; children: ReactNode; actions: ReactNode }) {
  const sway = useSway<HTMLDivElement>({ length: 1.7, start: 14 });
  useEffect(() => {
    document.getElementById("main")?.scrollTo?.(0, 0);
  }, []);
  return (
    <div className="mx-auto grid w-full max-w-[1320px] items-center gap-x-16 gap-y-10 px-4 pb-16 sm:px-6 lg:min-h-[calc(100dvh-var(--head))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:px-9">
      <div className="-mx-4 flex h-[340px] justify-center overflow-hidden sm:-mx-6 lg:-mx-9 lg:h-[600px] lg:self-start" aria-hidden>
        <div ref={sway} style={{ transformOrigin: "50% 0" }}>
          <span className="mx-auto block h-24 w-[3px] bg-line-2 lg:h-44" />
          {/* The string holds one corner only, so the sign tips over. */}
          <div className="big grid h-52 w-72 -translate-x-[6%] rotate-[24deg] place-items-center rounded-[4px_4px_26px_26px] bg-lime text-[120px] text-ink" style={{ transformOrigin: "50% 0" }}>
            {sign}
          </div>
        </div>
      </div>
      <div>
        <h1 className="big text-[clamp(44px,6.4vw,96px)]">{title}</h1>
        <div className="mt-5 max-w-[56ch] space-y-3 text-[17px] leading-relaxed text-mist">{children}</div>
        <div className="mt-8 flex flex-wrap gap-2">{actions}</div>
      </div>
    </div>
  );
}
