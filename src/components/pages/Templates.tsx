"use client";
import { Gamepad2, Pencil, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { clock } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { ASPECT_INFO, LAYOUT_INFO, TEMPLATE_INFO } from "@/lib/labels";
import { isPlayable } from "@/lib/play/state";
import { ASPECTS, DIMENSIONS, type Aspect } from "@/lib/schema";
import { TEMPLATES, TEMPLATE_KINDS, coverTime, getTemplate, shapeOf, templatePreview, type Template, type TemplateKind } from "@/lib/templates";
import { getTheme, is3D } from "@/lib/themes/registry";
import { LiveCanvas } from "../player/LiveCanvas";
import { PlayFrame } from "../player/PlayFrame";
import { Theatre } from "../player/Theatre";
import { Page } from "../shell/Shell";
import { Masonry } from "../ui/Masonry";
import { Segmented, Tabs, buttonClass, cx } from "../ui";

type VideoLang = "en" | "bn";
type Filter = "all" | "play" | "3d" | TemplateKind;
export const playable = (t: Template) => isPlayable(templatePreview(t, "en"));
export const ratioOf = (a: Aspect) => DIMENSIONS[a].w / DIMENSIONS[a].h;

export function TemplateCard({ template: t, text, aspect, onOpen }: { template: Template; text: VideoLang; aspect: Aspect; onOpen: () => void }) {
  const { L, N, lang } = useLang();
  const [over, setOver] = useState(false);
  const p = useMemo(() => ({ ...templatePreview(t, text), aspect }), [t, text, aspect]);
  return (
    <button type="button" onClick={onOpen} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} className="group block w-full cursor-pointer text-left">
      <span className="relative block overflow-hidden rounded-[3px_3px_16px_16px] transition-transform duration-300 ease-(--ease-spring) group-hover:-translate-y-1.5 group-active:scale-[.98]">
        <LiveCanvas project={p} still={aspect === shapeOf(t) ? `card-${t.id}-${text}` : undefined} motion="hover" active={over} poster={coverTime(t, text)} label={p.name} className="block w-full" />
      </span>
      <span className="mt-2.5 flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate text-[17px] font-[560] transition-[font-stretch,font-weight] duration-300 group-hover:font-[720] group-hover:[font-stretch:108%]">{t[lang].name}</span>
        {/* Under the picture, where it covers none of the words in it. */}
        {playable(t) ? (
          <span className="flex shrink-0 items-center gap-1.5 self-center text-[13.500px] font-[620] text-lime">
            <Gamepad2 size={16} aria-hidden /> <span className="max-sm:sr-only">{L("Playable", "খেলা যায়")}</span>
          </span>
        ) : null}
        <span className="text-[13.500px] text-moss tabular-nums">{N(clock(p.duration))}</span>
      </span>
    </button>
  );
}

/** One template, large. Interactive ones can be played on the spot. */
export function TemplateTheatre({ list, open, text, onText, onOpen }: { list: Template[]; open: Template | null; text: VideoLang; onText: (l: VideoLang) => void; onOpen: (t: Template | null) => void }) {
  const { L, N, lang } = useLang();
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const t = open;
  const project = useMemo(() => (t ? { ...templatePreview(t, text), aspect } : null), [t, text, aspect]);
  const theme = t ? getTheme(t.themeId) : null;
  const plays = !!t && playable(t);
  const size = aspect === "9:16" ? "h-[calc(100dvh-150px)] max-h-[860px] max-lg:h-[62dvh]" : aspect === "1:1" ? "w-[min(68dvh,86vw,46vw)] max-lg:w-[86vw]" : "w-[min(52vw,90vw)] max-lg:w-[90vw]";
  return (
    <Theatre
      id={t?.id ?? null}
      theme={theme}
      title={t?.[lang].name ?? ""}
      onClose={() => onOpen(null)}
      onStep={(by) => {
        const i = t ? list.indexOf(t) : -1;
        onOpen(list[(i + by + list.length) % list.length] ?? null);
      }}
      stage={
        t && project ? (
          <div className="overflow-hidden rounded-[3px_3px_20px_20px] shadow-2xl shadow-black/50">
            {plays ? <PlayFrame key={`${t.id}${text}${aspect}`} project={project} className={size} /> : <LiveCanvas key={`${t.id}${text}${aspect}`} project={project} poster={coverTime(t, text)} label={project.name} className={cx("block", size)} />}
          </div>
        ) : null
      }
    >
      {t && project && theme ? (
        <>
          <p className="mt-4 max-w-[46ch] text-[18px] leading-relaxed text-mist">{t.blurb[lang]}</p>
          {plays ? (
            <p className="mt-5 flex items-start gap-3 text-[15px] leading-relaxed text-fog">
              <Gamepad2 size={20} className="mt-0.5 shrink-0 text-lime" aria-hidden />
              {L("Press Start on the poster and play it yourself. Yours exports as a web page that plays anywhere, and as a normal MP4.", "পোস্টারে শুরু চাপুন, নিজেই খেলে দেখুন। আপনারটি এক্সপোর্ট হবে ওয়েব পেজ হিসেবে, যা সবখানে চলে, আর সাধারণ MP4 হিসেবেও।")}
            </p>
          ) : null}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Segmented label={L("Language of the video", "ভিডিওর ভাষা")} value={text} onChange={onText} options={[{ value: "en", label: "English" }, { value: "bn", label: "বাংলা" }]} />
            <Segmented label={L("Shape", "আকার")} value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ value: a, label: N(a), title: ASPECT_INFO[a][lang] }))} />
          </div>
          <Link href={`/studio?template=${t.id}&lang=${text}&aspect=${encodeURIComponent(aspect)}`} className={cx(buttonClass("primary", "lg"), "mt-5 w-full sm:w-auto")}>
            <Pencil size={19} aria-hidden /> {L("Make it mine", "নিজের করে নিন")}
          </Link>
          <h3 className="mt-10 mb-3 text-[15px] text-moss">
            {L(`${project.scenes.length} scenes, ${clock(project.duration)}, in the ${theme.name.en} theme`, `${N(project.scenes.length)}টি দৃশ্য, ${N(clock(project.duration))}, ${theme.name.bn} থিমে`)}
          </h3>
          <ol className="space-y-1.5">
            {project.scenes.map((s) => {
              const info = LAYOUT_INFO[s.layout];
              return (
                <li key={s.id} className="flex items-center gap-3 text-[15.500px]">
                  <info.icon size={17} className="shrink-0" style={{ color: info.color }} aria-hidden />
                  <span className="min-w-0 truncate" lang={text}>{s.headline}</span>
                  <span className="ml-auto text-[13.500px] whitespace-nowrap text-moss">{info[lang]}</span>
                </li>
              );
            })}
          </ol>
          <details className="mt-8">
            <summary className="cursor-pointer text-[15px] text-moss hover:text-fog">{L("Read the script", "স্ক্রিপ্ট পড়ুন")}</summary>
            <p lang={text} className="mt-3 max-w-[60ch] text-[16px] leading-relaxed text-mist">{project.script}</p>
          </details>
        </>
      ) : null}
    </Theatre>
  );
}

export function Templates() {
  const { L, N, lang } = useLang();
  const router = useRouter();
  const open = getTemplate(useSearchParams().get("open")) ?? null;
  const [picked, setPicked] = useState<VideoLang | null>(null);
  const text = picked ?? lang;
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const fits = (t: Template, f: Filter) => f === "all" || (f === "play" ? playable(t) : f === "3d" ? is3D(getTheme(t.themeId)) : t.kind === f);
  const list = useMemo(() => {
    const ask = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return TEMPLATES.filter((t) => fits(t, filter) && ask.every((w) => `${t.en.name} ${t.bn.name} ${t.blurb.en} ${t.blurb.bn} ${t.en.script} ${t.bn.script} ${TEMPLATE_INFO[t.kind].en} ${TEMPLATE_INFO[t.kind].bn}`.toLowerCase().includes(w)));
  }, [q, filter]);
  const show = (t: Template | null) => router.replace(t ? `/templates?open=${t.id}` : "/templates", { scroll: false });
  const count = (f: Filter) => N(TEMPLATES.filter((t) => fits(t, f)).length);
  return (
    <Page title={L("Templates", "টেমপ্লেট")}>
      <label className="relative -mt-2 mb-7 block">
        <span className="sr-only">{L("Search templates", "টেমপ্লেট খুঁজুন")}</span>
        <Search size={26} className="absolute top-1/2 left-0 -translate-y-1/2 text-lime" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("What is your video about?", "আপনার ভিডিও কী নিয়ে?")} className="h-16 w-full border-b-2 border-line-2 bg-transparent pl-11 text-[clamp(20px,2.4vw,30px)] outline-none transition-colors placeholder:text-moss focus:border-lime" />
      </label>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <Tabs
          label={L("Filter templates", "টেমপ্লেট বাছুন")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: L("All", "সব"), count: count("all") },
            { value: "play", label: L("Playable", "খেলা যায়"), count: count("play") },
            { value: "3d", label: L("3D", "থ্রিডি"), count: count("3d") },
            ...TEMPLATE_KINDS.map((k) => ({ value: k as Filter, label: TEMPLATE_INFO[k][lang], count: count(k) })),
          ]}
        />
        <Segmented label={L("Language of the video", "ভিডিওর ভাষা")} value={text} onChange={setPicked} options={[{ value: "en", label: "English" }, { value: "bn", label: "বাংলা" }]} />
      </div>
      {list.length ? (
        <Masonry items={list} keyOf={idOf} ratio={shape} span={wide} foot={46} min={210} gap={24}>
          {(t) => <TemplateCard template={t} text={text} aspect={shapeOf(t)} onOpen={() => show(t)} />}
        </Masonry>
      ) : (
        <p className="py-16 text-[20px] text-mist">
          {L("No template for that yet. ", "এই বিষয়ে এখনও টেমপ্লেট নেই। ")}
          <Link href="/studio?new=1" className="text-lime underline decoration-2 underline-offset-4">{L("Start from your own words", "নিজের কথা দিয়ে শুরু করুন")}</Link>
        </p>
      )}
      <TemplateTheatre list={list.length ? list : TEMPLATES} open={open} text={text} onText={setPicked} onOpen={show} />
    </Page>
  );
}
const idOf = (t: Template) => t.id;
export const shape = (t: Template) => ratioOf(shapeOf(t));
export const wide = (t: Template) => (shapeOf(t) === "16:9" ? 2 : 1);
