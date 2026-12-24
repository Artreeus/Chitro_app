"use client";
import { DAILY_FREE_NEURONS } from "@/lib/cloudflare/models";
import { msToReset, useUsage, type UsageKind } from "@/lib/cloudflare/store";
import { useCountdown, useNow } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { Meter, cx } from "../ui";

const KIND: Record<UsageKind, { en: string; bn: string; color: string }> = {
  voice: { en: "Listening to audio", bn: "অডিও শোনা", color: "#e2f46c" },
  scenes: { en: "Designing scenes", bn: "দৃশ্য তৈরি", color: "#6fe0b4" },
  caption: { en: "Writing captions", bn: "ক্যাপশন লেখা", color: "#7fb8ff" },
  image: { en: "Making pictures", bn: "ছবি তৈরি", color: "#ff9db1" },
};

export function NeuronCard({ className }: { className?: string }) {
  const { L, N } = useLang();
  const u = useUsage();
  const now = useNow();
  const c = useCountdown(now ? msToReset(now) : 0);
  const by = (Object.keys(KIND) as UsageKind[]).map((k) => ({ k, n: u.log.filter((e) => e.kind === k).reduce((a, e) => a + e.neurons, 0) })).filter((x) => x.n > 0.5);
  const fmt = (n: number) => N(Math.round(n).toLocaleString("en-US"));
  return (
    <section className={cx("panel px-6 pt-7 pb-6", className)} aria-label={L("Today's free AI allowance", "আজকের ফ্রি AI সীমা")}>
      <h2 className="text-[16px] text-mist">{L("Free Neurons left today", "আজকের বাকি ফ্রি নিউরন")}</h2>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="big text-[72px] text-lime tabular-nums">{fmt(u.left)}</span>
        <span className="text-sm text-moss">/ {fmt(DAILY_FREE_NEURONS)}</span>
      </p>
      <div className="mt-4">
        <Meter value={1 - u.share} tone={u.share > 0.85 ? "coral" : "lime"} label={L("Neurons left", "বাকি নিউরন")} />
      </div>
      {by.length ? (
        <ul className="mt-4 space-y-1.5 text-[14px] text-mist">
          {by.map(({ k, n }) => (
            <li key={k} className="flex items-center gap-2">
              <span className="h-3 w-2.5 rounded-[1px_1px_5px_5px]" style={{ background: KIND[k].color }} />
              {L(KIND[k].en, KIND[k].bn)}
              <span className="ml-auto tabular-nums">{fmt(n)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[14px] text-moss">{L("Nothing used yet today. A one-minute video takes roughly 400.", "আজ এখনও কিছু খরচ হয়নি। এক মিনিটের ভিডিওতে মোটামুটি ৪০০ লাগে।")}</p>
      )}
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5 text-[14px]">
        <span className="text-mist">{L("Resets at 00:00 UTC, 6:00 AM in Bangladesh", "রিসেট: বাংলাদেশ সময় সকাল ৬টা (০০:০০ UTC)")}</span>
        <span className="text-fog tabular-nums" suppressHydrationWarning>
          {N(`${c.h}:${c.m}:${c.s}`)}
        </span>
      </div>
    </section>
  );
}
