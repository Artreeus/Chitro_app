"use client";
import { Check, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { sentenceClip, themeSample } from "@/lib/demos";
import { useSettled } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { ASPECT_INFO, LAYOUT_INFO, TAG_INFO, TRANSITION_INFO } from "@/lib/labels";
import { ASPECTS, LAYOUTS, TRANSITIONS, type Aspect, type LayoutKind, type TransitionKind } from "@/lib/schema";
import { starter } from "@/lib/studio/starter";
import { GALLERY } from "@/lib/themes/registry";
import type { ThemeConfig } from "@/lib/themes/types";
import { LiveCanvas } from "../player/LiveCanvas";
import { Theatre } from "../player/Theatre";
import { Page } from "../shell/Shell";
import { Masonry } from "../ui/Masonry";
import { Button, Segmented, Tabs, cx } from "../ui";
import { ratioOf } from "./Templates";

const bangla = (s: string) => /[\u0980-\u09FF]/.test(s);

/** A type specimen for moving pictures: one sentence, set in every theme at once. */
export function Themes() {
  const { L, N, lang } = useLang();
  const router = useRouter();
  const q = useSearchParams().get("open");
  const open = GALLERY.find((t) => t.id === q) ?? null;
  const [tag, setTag] = useState("all");
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [say, setSay] = useState("");
  const text = useSettled(say);
  const [layout, setLayout] = useState<LayoutKind | null>(null);
  const [cut, setCut] = useState<TransitionKind | null>(null);
  const list = useMemo(() => GALLERY.filter((t) => tag === "all" || (t.tags as string[]).includes(tag)), [tag]);
  const clip = useCallback((t: ThemeConfig) => (text.trim() ? sentenceClip(text, t, aspect) : themeSample(t, lang, aspect)), [text, aspect, lang]);
  const show = (t: ThemeConfig | null) => {
    setLayout(null);
    setCut(null);
    router.replace(t ? `/themes?open=${t.id}` : "/themes", { scroll: false });
  };
  const ratio = useCallback(() => ratioOf(aspect), [aspect]);
  const use = (t: ThemeConfig) => {
    starter.give({ themeId: t.id, aspect, text: text.trim() || undefined, language: text.trim() ? (bangla(text) ? "bn" : "en") : undefined });
    router.push("/studio?new=1");
  };
  const mine = text.trim() && !layout && !cut;
  return (
    <Page title={L("Themes", "থিম")} intro={L("Every poster below is a real frame from the studio. Type a sentence and see it in all of them.", "নিচের প্রতিটি পোস্টার স্টুডিওর আসল ফ্রেম। একটি বাক্য লিখুন, সবগুলোতে দেখুন।")}>
      <label className="mb-7 block">
        <span className="sr-only">{L("Your sentence", "আপনার বাক্য")}</span>
        <input value={say} maxLength={120} onChange={(e) => setSay(e.target.value)} placeholder={L("Type your sentence here", "আপনার বাক্যটি এখানে লিখুন")} className="h-20 w-full border-b-2 border-line-2 bg-transparent text-[clamp(26px,4vw,52px)] font-[650] outline-none transition-colors placeholder:font-[430] placeholder:text-moss focus:border-lime" style={{ fontStretch: "86%" }} />
      </label>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <Tabs label={L("Filter by mood", "ধরন অনুযায়ী বাছুন")} value={tag} onChange={setTag} options={Object.entries(TAG_INFO).map(([k, v]) => ({ value: k, label: v[lang], count: N(k === "all" ? GALLERY.length : GALLERY.filter((t) => (t.tags as string[]).includes(k)).length) }))} />
        <Segmented label={L("Shape", "আকার")} value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ value: a, label: N(a), title: ASPECT_INFO[a][lang] }))} />
      </div>
      <Masonry items={list} keyOf={idOf} ratio={ratio} foot={46} min={aspect === "16:9" ? 360 : aspect === "1:1" ? 250 : 215} gap={24}>
        {(t) => (
          <button type="button" onClick={() => show(t)} className="group block w-full cursor-pointer text-left">
            <span className="block overflow-hidden rounded-[3px_3px_16px_16px] transition-transform duration-300 ease-(--ease-spring) group-hover:-translate-y-1.5 group-active:scale-[.98]">
              <LiveCanvas project={clip(t)} still={!text.trim() && aspect === "9:16" ? `theme-${t.id}-${lang}` : undefined} label={t.name[lang]} className="block w-full" />
            </span>
            <span className="mt-2.5 block truncate text-[17px] font-[560] transition-[font-stretch,font-weight] duration-300 group-hover:font-[720] group-hover:[font-stretch:108%]">{t.name[lang]}</span>
          </button>
        )}
      </Masonry>
      <Theatre
        id={open?.id ?? null}
        theme={open}
        title={open?.name[lang] ?? ""}
        onClose={() => show(null)}
        onStep={(by) => {
          const all = open && list.includes(open) ? list : GALLERY;
          show(all[(all.indexOf(open!) + by + all.length) % all.length]);
        }}
        stage={
          open ? (
            <div className="overflow-hidden rounded-[3px_3px_20px_20px] shadow-2xl shadow-black/50">
              <LiveCanvas key={`${layout}${cut}${mine}`} project={mine ? clip(open) : themeSample(open, lang, aspect, layout ?? undefined, cut ?? undefined)} label={open.name[lang]} className={cx("block", aspect === "9:16" ? "h-[calc(100dvh-150px)] max-h-[860px] max-lg:h-[62dvh]" : aspect === "1:1" ? "w-[min(68dvh,46vw)] max-lg:w-[86vw]" : "w-[52vw] max-lg:w-[90vw]")} />
            </div>
          ) : null
        }
      >
        {open ? (
          <>
            <p className="mt-4 max-w-[46ch] text-[18px] leading-relaxed text-mist">{open.blurb[lang]}</p>
            <Button tone="primary" size="lg" icon={Plus} className="mt-7 w-full sm:w-auto" onClick={() => use(open)}>
              {L("Start a video in this theme", "এই থিমে ভিডিও শুরু করুন")}
            </Button>
            <h3 className="mt-10 mb-3 text-[15px] text-moss">{L(`All ${LAYOUTS.length} scene types. Pick one to see it.`, `${N(LAYOUTS.length)} রকম দৃশ্য। দেখতে একটি বাছুন।`)}</h3>
            <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
              {LAYOUTS.map((k) => {
                const info = LAYOUT_INFO[k];
                const on = !mine && (layout ?? open.sample.layout) === k;
                return (
                  <button key={k} type="button" aria-pressed={on} onClick={() => setLayout(k)} className={cx("flex h-10 cursor-pointer items-center gap-2.5 text-left text-[15.500px] transition-colors", on ? "font-[650] text-lime" : "text-mist hover:text-fog")}>
                    <info.icon size={16} className="shrink-0" style={{ color: on ? undefined : info.color }} aria-hidden /> {info[lang]}
                  </button>
                );
              })}
            </div>
            <h3 className="mt-8 mb-3 text-[15px] text-moss">{L("Ways to change scenes", "দৃশ্য বদলের ধরন")}</h3>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {TRANSITIONS.map((k) => (
                <button key={k} type="button" aria-pressed={cut === k} onClick={() => setCut(cut === k ? null : k)} className={cx("flex h-9 cursor-pointer items-center gap-1.5 text-[15.500px] transition-colors", cut === k ? "font-[650] text-lime" : "text-mist hover:text-fog")}>
                  {cut === k ? <Check size={14} strokeWidth={3} aria-hidden /> : null} {TRANSITION_INFO[k][lang]}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </Theatre>
    </Page>
  );
}
const idOf = (t: ThemeConfig) => t.id;
