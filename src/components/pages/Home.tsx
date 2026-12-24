"use client";
import { ArrowRight, Mic } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useProjects, useSettled } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { ASPECT_INFO } from "@/lib/labels";
import { ASPECTS, type Aspect } from "@/lib/schema";
import { SAYINGS } from "@/lib/sayings";
import { POSTERS, playedClip, posterClip, type PosterSpec } from "@/lib/stills";
import { starter } from "@/lib/studio/starter";
import { TEMPLATES, getTemplate, shapeOf, type Template } from "@/lib/templates";
import { getTheme } from "@/lib/themes/registry";
import { useDragScroll, useSway } from "@/lib/ui/sway";
import { useTypist } from "@/lib/ui/typist";
import { LiveCanvas } from "../player/LiveCanvas";
import { PlayFrame } from "../player/PlayFrame";
import { Button, Segmented, buttonClass, cx } from "../ui";
import { Masonry } from "../ui/Masonry";
import { TourOffer } from "../shell/Tour";
import { ProjectCard } from "./ProjectCard";
import { TemplateCard, TemplateTheatre, shape, wide } from "./Templates";

const SHOWN = ["lucky-wheel", "surprise-gift", "deep-sea", "wedding-invite", "new-year", "product-in-3d", "recipe-steps", "thirsty-crow", "noboborsho", "year-in-blocks", "todays-menu", "award-night"].map((id) => getTemplate(id)).filter((t): t is Template => !!t);

function Poster({ spec, say, onPick }: { spec: PosterSpec; say: string; onPick: () => void }) {
  const { L, lang } = useLang();
  const [over, setOver] = useState(false);
  const theme = getTheme(spec.theme);
  const sway = useSway<HTMLButtonElement>({ length: 1 + spec.drop / 60, start: (spec.w % 7) - 3 });
  const project = useMemo(() => posterClip(spec, say), [spec, say]);
  const still = `home-${spec.theme}-${lang}`;
  return (
    <button ref={sway} type="button" onClick={onPick} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} aria-label={L(`Make this video in the ${theme.name.en} theme`, `${theme.name.bn} থিমে ভিডিওটি বানান`)} className="group relative block shrink-0 cursor-pointer select-none" style={{ width: spec.w, paddingTop: spec.drop }}>
      <span aria-hidden className="absolute top-0 left-[16%] w-[3px] bg-ink" style={{ height: spec.drop + 4 }} />
      <span aria-hidden className="absolute top-0 right-[16%] w-[3px] bg-ink" style={{ height: spec.drop + 4 }} />
      <span className="relative block overflow-hidden rounded-[3px_3px_16px_16px] shadow-xl shadow-black/35 transition-transform duration-300 ease-(--ease-spring) group-hover:scale-[1.045] group-active:scale-[.98]" style={{ transformOrigin: "50% 0" }}>
        <LiveCanvas project={project} still={say === SAYINGS[lang][0] ? still : undefined} first label="" active={over} className="pointer-events-none block w-full" />
        <span className={cx("absolute inset-x-0 bottom-0 flex h-10 items-center justify-between bg-lime px-3.5 text-[14.500px] font-[650] text-ink transition-transform duration-300 ease-(--ease-soft)", over ? "" : "translate-y-full group-focus-visible:translate-y-0")}>
          <span className="truncate">{theme.name[lang]}</span>
          <ArrowRight size={16} className="shrink-0" aria-hidden />
        </span>
      </span>
    </button>
  );
}

function Composer() {
  const { L, N, lang } = useLang();
  const router = useRouter();
  const [text, setText] = useState("");
  const [focus, setFocus] = useState(false);
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const box = useRef<HTMLTextAreaElement>(null);
  const row = useDragScroll<HTMLDivElement>();
  const { typed, line } = useTypist(SAYINGS[lang], !focus && !text);
  const own = useSettled(text.trim(), 320);
  const say = own.length > 1 ? own : line;
  const bn = /[\u0980-\u09FF]/.test(text || line);

  // The box grows with the words, and long text gets smaller, so it never pushes the posters away.
  const size = text.length > 90 ? "text-[clamp(30px,4.2vw,64px)]" : text.length > 42 ? "text-[clamp(38px,6vw,92px)]" : "text-[clamp(46px,8.8vw,138px)]";
  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      if (!text) return void (el.style.height = "");
      el.style.height = "0px";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    void document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text, size]);

  const make = (themeId?: string, shape: Aspect = aspect) => {
    const words = text.trim() || line;
    starter.give({ text: words, go: true, themeId, aspect: shape, language: /[\u0980-\u09FF]/.test(words) ? "bn" : "en" });
    router.push("/studio?new=1");
  };

  return (
    <section>
      <div className="on-lime relative bg-lime px-4 pt-8 pb-32 text-ink sm:px-6 lg:px-9 lg:pt-11">
        <h1 className="text-[18px] font-[560] sm:text-[20px]">{L("Type something. Watch it move.", "কিছু লিখুন। চলতে দেখুন।")}</h1>
        <div data-tour="write" className="relative mt-2 grid [&>*]:[grid-area:1/1]">
          {/* Room for the longest sentence is kept from the start, so nothing below moves while it types. */}
          {!text ? SAYINGS[lang].map((s) => <p key={s} aria-hidden lang={lang} className={cx("big invisible pt-[.1em]", size)}>{s}</p>) : null}
          {!text ? (
            <p aria-hidden lang={bn ? "bn" : "en"} className={cx("big pointer-events-none pt-[.1em] whitespace-pre-wrap", size, focus && "opacity-30")}>
              {focus ? L("Your words", "আপনার কথা") : typed}
              {focus ? null : <span className="ml-[.04em] inline-block h-[.72em] w-[.07em] animate-[caret_1s_steps(1)_infinite] bg-ink align-baseline" />}
            </p>
          ) : null}
          <textarea
            ref={box}
            rows={1}
            value={text}
            maxLength={600}
            lang={bn ? "bn" : "en"}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onChange={(e) => setText(e.target.value.replace(/\n/g, " "))}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              make();
            }}
            aria-label={L("What should the video say?", "ভিডিওতে কী বলা হবে?")}
            className={cx("big relative block h-full min-h-[1.15em] w-full resize-none overflow-hidden bg-transparent pt-[.1em] caret-ink outline-none", size)}
          />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button tone="ink" size="lg" onClick={() => make()}>
            {L("Make this video", "ভিডিওটি বানান")} <ArrowRight size={20} aria-hidden />
          </Button>
          <Segmented dark label={L("Shape", "আকার")} value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ value: a, label: N(a), title: ASPECT_INFO[a][lang] }))} />
          <Link href="/studio?new=1" onClick={() => starter.take()} className="flex h-11 items-center gap-2 px-1 text-[17px] font-[600] underline decoration-2 underline-offset-[6px] transition-[text-underline-offset] duration-200 hover:underline-offset-[9px]">
            <Mic size={18} aria-hidden /> {L("Start with your voice", "কণ্ঠ দিয়ে শুরু করুন")}
          </Link>
          <Suspense><TourOffer /></Suspense>
        </div>
      </div>
      <div className="relative -mt-[88px]">
        <div aria-hidden className="absolute inset-x-0 top-0 z-10 h-[6px] bg-ink" />
        <div ref={row} data-tour="posters" className="rail cursor-grab overflow-x-auto overflow-y-hidden pt-[3px] pb-14 active:cursor-grabbing">
          <div className="flex w-max items-start gap-7 px-4 sm:px-6 lg:px-9">
            {POSTERS.map((p) => (
              <Poster key={p.theme} spec={p} say={say} onPick={() => make(p.theme, p.aspect)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mounts its content once it is close to the screen, because a playing video costs work. */
function Near({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {near ? children : null}
    </div>
  );
}

export function Home() {
  const { L, N, lang } = useLang();
  const rows = useProjects();
  const [open, setOpen] = useState<Template | null>(null);
  const [picked, setPicked] = useState<"en" | "bn" | null>(null);
  const text = picked ?? lang;
  const wheel = useMemo(() => playedClip("lucky-wheel", lang), [lang]);
  const recent = rows?.slice(0, 5) ?? [];
  return (
    <>
      <Composer />

      {recent.length ? (
        <section className="mx-auto max-w-[1480px] px-4 pt-8 sm:px-6 lg:px-9">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="big text-[clamp(30px,3.6vw,50px)]">{L("Pick up where you left off", "যেখানে থেমেছিলেন")}</h2>
            <Link href="/videos" className="text-[16px] whitespace-nowrap text-mist underline decoration-line-2 decoration-2 underline-offset-[6px] hover:text-fog hover:decoration-lime">{L("All my videos", "আমার সব ভিডিও")}</Link>
          </div>
          <ul className="rail -mx-4 flex items-end gap-6 overflow-x-auto px-4 pb-2">
            {recent.map((r) => (
              <li key={r.id} className={cx("shrink-0", r.data.aspect === "16:9" ? "w-[370px]" : r.data.aspect === "1:1" ? "w-[240px]" : "w-[180px]")}>
                <ProjectCard row={r} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-16 bg-[#0a1340] py-14 lg:py-20">
        <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-9">
          <h2 className="big text-[clamp(44px,8.6vw,134px)] text-[#ffd166]">{L("Some videos answer back", "কিছু ভিডিও জবাব দেয়")}</h2>
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_290px]">
            <Near className="aspect-video w-full overflow-hidden rounded-[3px_3px_22px_22px] bg-black/30">
              <PlayFrame project={wheel} still={`play-lucky-wheel-${lang}`} className="w-full" />
            </Near>
            <div className="text-[17px] leading-relaxed text-[#cdd6ff]">
              <p>{L("A wheel to spin, gifts to open, a cube to turn with a finger. A quiz that keeps score. A story with two endings. Buttons that open your shop.", "চাকা ঘোরে, উপহার খোলে, আঙুলে ঘোরে কিউব। কুইজ স্কোর রাখে। গল্পের দুই রকম শেষ। বোতামে খোলে আপনার দোকান।")}</p>
              <p className="mt-4">{L("It exports as one web page that plays anywhere, even offline.", "এক্সপোর্ট হয় একটিমাত্র ওয়েব পেজ হয়ে। সবখানে চলে, ইন্টারনেট ছাড়াও।")}</p>
              <Link href="/studio?template=lucky-wheel" className={cx(buttonClass("primary"), "mt-6")}>
                {L("Make a wheel like this", "এমন একটি চাকা বানান")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1480px] px-4 pt-16 sm:px-6 lg:px-9 lg:pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <h2 className="big max-w-[18ch] text-[clamp(40px,6vw,92px)]">{L("Or begin with one that is finished", "অথবা তৈরি একটি দিয়ে শুরু করুন")}</h2>
          <Link href="/templates" className={buttonClass("soft", "lg")}>
            {L(`All ${TEMPLATES.length} templates`, `সব ${N(TEMPLATES.length)}টি টেমপ্লেট`)} <ArrowRight size={19} aria-hidden />
          </Link>
        </div>
        <Masonry items={SHOWN} keyOf={idOf} ratio={shape} span={wide} foot={46} min={210} gap={24}>
          {(t) => <TemplateCard template={t} text={text} aspect={shapeOf(t)} onOpen={() => setOpen(t)} />}
        </Masonry>
        <TemplateTheatre list={SHOWN} open={open} text={text} onText={setPicked} onOpen={setOpen} />
      </section>

      <footer className="mx-auto max-w-[1480px] px-4 pt-20 pb-14 sm:px-6 lg:px-9">
        <p className="big max-w-[22ch] text-[clamp(30px,4.4vw,64px)] text-mist">
          {L("Free, no watermark, and your videos stay on this device.", "ফ্রি, ওয়াটারমার্ক নেই, আর আপনার ভিডিও এই ডিভাইসেই থাকে।")}
        </p>
        <p className="mt-5 max-w-[60ch] text-[16px] leading-relaxed text-moss">
          {L("The optional AI runs on your own free Cloudflare account. Only the script or voice you ask it to read is sent there.", "AI ব্যবহার ঐচ্ছিক, চলে আপনার নিজের ফ্রি Cloudflare অ্যাকাউন্টে। যে স্ক্রিপ্ট বা কণ্ঠ পড়তে দেবেন, শুধু সেটুকুই সেখানে যায়।")}
        </p>
      </footer>
    </>
  );
}
const idOf = (t: Template) => t.id;
