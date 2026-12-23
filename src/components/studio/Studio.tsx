"use client";
import { motion } from "framer-motion";
import { Check, CircleHelp, CloudOff, Ellipsis, History as HistoryIcon, Languages, Play, Redo2, Search, Settings2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { settings } from "@/lib/cloudflare/store";
import { explain } from "@/lib/cloudflare/errors";
import { demoProjects } from "@/lib/demos";
import { useIsClient, useMedia } from "@/lib/hooks";
import { savedLang, useLang } from "@/lib/i18n";
import { isPlayable } from "@/lib/play/state";
import { ASPECTS, blankProject, type VideoProject } from "@/lib/schema";
import { loadProject, saveProject } from "@/lib/storage/db";
import { player } from "@/lib/studio/player";
import { attachVoice, run } from "@/lib/studio/run";
import { starter } from "@/lib/studio/starter";
import { useStudio } from "@/lib/studio/store";
import { getTemplate, projectFromTemplate } from "@/lib/templates";
import { THEMES } from "@/lib/themes/registry";
import { PlayFull } from "../player/PlayFrame";
import { openFinder } from "../shell/Finder";
import { openShortcuts } from "../shell/Shortcuts";
import { Button, Menu, Spinner, buttonClass, cx, spring, toast, type MenuItem } from "../ui";
import { History } from "./History";
import { StaleBanner } from "./StaleBanner";
import { StepDownload } from "./StepDownload";
import { StepEdit } from "./StepEdit";
import { StepLook } from "./StepLook";
import { StepPreview } from "./StepPreview";
import { StepWords } from "./StepWords";

const STEPS = [
  { en: "Words", bn: "কথা" },
  { en: "Look", bn: "লুক" },
  { en: "Preview", bn: "প্রিভিউ" },
  { en: "Edit", bn: "এডিট" },
  { en: "Download", bn: "ডাউনলোড" },
];

export function Studio() {
  const { L, lang } = useLang();
  const router = useRouter();
  const q = useSearchParams();
  const id = q.get("id");
  const demo = q.get("demo");
  const theme = q.get("theme");
  const template = q.get("template");
  const textLang = q.get("lang");
  const shape = q.get("aspect");
  const wantStep = Number(q.get("step")) || 0;
  const project = useStudio((s) => s.project);
  const elsewhere = useStudio((s) => s.elsewhere);
  const [missing, setMissing] = useState(false);
  /** Which way the next step comes in from. */
  const [dir, setDir] = useState(0);
  const [play, setPlay] = useState(false);
  const [past, setPast] = useState(false);
  const wide = useMedia("(min-width: 1280px)");

  useEffect(() => {
    let live = true;
    const open = (p: VideoProject) => {
      if (!live) return;
      run.clear();
      player.reset();
      setMissing(false);
      useStudio.getState().open(p);
    };
    const cur = useStudio.getState().project;
    void (async () => {
      // React may run this effect twice while developing. Only the run that stays alive does anything.
      await Promise.resolve();
      if (!live) return;
      const s = settings.get();
      const brand = { handle: s.handle, accent: s.accent || null, logoId: s.logoId };
      if (demo) {
        const d = demoProjects().find((x) => x.id === demo);
        if (!d) return setMissing(true);
        if (!(await loadProject(d.id))) await saveProject({ ...d, createdAt: Date.now(), updatedAt: Date.now() });
        if (live) router.replace(`/studio?id=${d.id}${wantStep ? `&step=${wantStep}` : ""}`);
      } else if (template) {
        const t = getTemplate(template);
        if (!t) return setMissing(true);
        const words = textLang === "bn" || textLang === "en" ? textLang : savedLang();
        const p = projectFromTemplate(t, words, { ...brand, aspect: ASPECTS.find((a) => a === shape) });
        await saveProject(p);
        toast(savedLang() === "bn" ? "আপনার কপি তৈরি। যেকোনো লেখায় ক্লিক করে বদলান।" : "Your copy is ready. Click any words in the picture to change them.");
        router.replace(`/studio?id=${p.id}`);
      } else if (id) {
        if (cur?.id === id) return;
        const p = await loadProject(id);
        if (p) open(wantStep && p.scenes.length ? { ...p, step: Math.min(5, wantStep) } : p);
        else if (live) setMissing(true);
      } else {
        const from = starter.take();
        const look = [from?.themeId, theme].find((x) => THEMES.some((t) => t.id === x));
        open(
          blankProject({
            language: from?.language ?? savedLang(), aspect: from?.aspect ?? "9:16", script: from?.text ?? "", ...(look ? { themeId: look } : {}),
            options: { captions: true, captionStyle: s.captionStyle, particles: true, progressBar: true, waveform: false, ...brand },
            mix: { voiceVolume: 1, polish: true, music: "calm", musicVolume: 0.35, ducking: true, sfx: true, sfxVolume: 0.4 },
          }),
        );
        const voice = await from?.audio;
        if (voice) await attachVoice(voice, voice.name).catch((e) => toast(explain(e)[savedLang()], "error"));
        if (from?.text && from.go) await run.offline(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [id, demo, theme, template, textLang, shape, wantStep, router]);

  useEffect(
    () => () => {
      run.clear();
      player.reset();
      useStudio.getState().close();
    },
    [],
  );

  // A new video gets its own address after the first edit, so a reload brings it back.
  const edited = !!project && project.updatedAt !== project.createdAt;
  useEffect(() => {
    if (project && edited && !id && !demo && !template) window.history.replaceState(null, "", `/studio?id=${project.id}`);
  }, [project, edited, id, demo, template]);

  // The soundtrack is rebuilt a moment after the last audible change.
  const step = project?.step ?? 1;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!project || step < 3) {
      player.pause();
      return;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void player.sync(project), 220);
    return () => clearTimeout(timer.current);
  }, [project, step]);

  if (missing)
    return (
      <div className="px-4 py-20 sm:px-6 lg:px-9">
        <h1 className="big max-w-[16ch] text-[clamp(40px,7vw,104px)]">{L("This video is not in this browser", "এই ভিডিওটি এই ব্রাউজারে নেই")}</h1>
        <p className="mt-6 max-w-[56ch] text-[17px] text-mist">{L("It may have been erased, or made in another browser. If you have a backup file, restore it in My videos.", "এটি হয়তো মুছে ফেলা হয়েছে, অথবা অন্য ব্রাউজারে তৈরি। ব্যাকআপ ফাইল থাকলে আমার ভিডিও থেকে ফিরিয়ে আনুন।")}</p>
        <Link href="/videos" className={cx(buttonClass("primary", "lg"), "mt-8")}>{L("Go to My videos", "আমার ভিডিওতে যান")}</Link>
      </div>
    );
  if (!project || demo || template || (id && project.id !== id)) return <div className="grid place-items-center py-32 text-mist"><Spinner /></div>;

  const reach = project.scenes.length ? 5 : project.script.trim() ? 2 : 1;
  const at = Math.min(step, reach);
  const go = (n: number) => {
    setDir(Math.sign(n - at));
    // Whatever was saved while the step was finishing counts too.
    const now = useStudio.getState().project ?? project;
    useStudio.setState({ project: { ...now, step: n } });
    void saveProject({ ...now, step: n });
    if (n < 3) player.pause();
    window.scrollTo({ top: 0 });
  };
  const reload = async () => {
    const p = await loadProject(project.id);
    if (p) useStudio.getState().open({ ...p, step: at });
  };
  const playable = at >= 3 && isPlayable(project);
  return (
    // The editor fills the window exactly. The other steps scroll, and are never shorter than the window.
    <div className={cx("flex min-h-[calc(100dvh-var(--head))] flex-col [--steps:58px]", at === 4 && "lg:h-[calc(100dvh-var(--head))] lg:overflow-clip")}>
      <Header project={project} onHistory={() => setPast(true)} onPlay={playable ? () => { player.pause(); setPlay(true); } : null} steps={wide ? <Steps at={at} reach={reach} onGo={go} inHeader /> : null} />
      {wide ? null : <Steps at={at} reach={reach} onGo={go} />}
      {elsewhere ? (
        <div role="alert" className="on-lime flex flex-wrap items-center gap-x-5 gap-y-2 bg-fog px-4 py-2.5 text-[15px] text-ink sm:px-6">
          <span className="flex-1">{L("This video was changed in another tab. Load that version before you go on, or the two will overwrite each other.", "ভিডিওটি আরেকটি ট্যাবে বদলেছে। এগোনোর আগে সেটি লোড করুন, নইলে একটি আরেকটিকে মুছে দেবে।")}</span>
          <Button size="sm" tone="ink" onClick={() => void reload()}>{L("Load the newer one", "নতুনটি লোড করুন")}</Button>
        </div>
      ) : null}
      {at >= 3 ? <StaleBanner project={project} /> : null}
      <motion.div key={at} initial={dir ? { opacity: 0, x: dir * 60 } : false} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className={cx("flex flex-1 flex-col", at === 4 && "lg:min-h-0")}>
        {at === 1 ? <StepWords project={project} onNext={() => go(2)} /> : null}
        {at === 2 ? <StepLook project={project} onBack={() => go(1)} onNext={() => go(3)} /> : null}
        {at === 3 ? <StepPreview project={project} onBack={() => go(2)} onWords={() => go(1)} onEdit={() => go(4)} onNext={() => go(5)} /> : null}
        {at === 4 ? <StepEdit project={project} onBack={() => go(3)} onNext={() => go(5)} /> : null}
        {at === 5 ? <StepDownload project={project} onBack={() => go(4)} onPlay={() => setPlay(true)} /> : null}
      </motion.div>
      {play ? <PlayFull project={project} onClose={() => setPlay(false)} /> : null}
      <History open={past} onClose={() => setPast(false)} project={project} lang={lang} />
    </div>
  );
}

/** Where you are and what is still to come. On a phone all five fit next to each other, number above name. */
function Steps({ at, reach, onGo, inHeader }: { at: number; reach: number; onGo: (n: number) => void; inHeader?: boolean }) {
  const { L, N, lang } = useLang();
  return (
    <nav data-tour="steps" aria-label={L("Steps", "ধাপ")} className={inHeader ? "shrink-0" : "sticky top-(--head) z-30 h-(--steps) shrink-0 bg-ink"}>
      <ol className={cx("flex", !inHeader && "border-t-[5px] border-line-2 px-2 sm:justify-center")}>
        {STEPS.map((s, i) => {
          const n = i + 1;
          const on = n === at;
          return (
            <li key={s.en} className={inHeader ? "" : "min-w-0 flex-1 sm:flex-none"}>
              <button type="button" disabled={n > reach} aria-current={on ? "step" : undefined} onClick={() => onGo(n)} className={cx("relative flex cursor-pointer items-center whitespace-nowrap transition-colors disabled:cursor-default disabled:opacity-40", inHeader ? "h-11 gap-2 px-4 text-[15.500px]" : "h-[52px] w-full flex-col justify-center gap-0.5 text-[12.500px] sm:flex-row sm:gap-2 sm:px-5 sm:text-[15.500px]", on ? "font-[650] text-ink" : "text-mist enabled:hover:text-fog")}>
                {on ? <motion.span layoutId="step-tab" transition={spring} className={cx("absolute right-0 bottom-0 left-0 rounded-[0_0_14px_14px] bg-lime", inHeader ? "top-0" : "-top-[5px]")} /> : null}
                {n < at ? <Check size={14} strokeWidth={3.4} className="relative text-lime" aria-hidden /> : <span className={cx("relative text-[13px] leading-none", on ? "text-ink/70" : "text-moss")}>{N(n)}</span>}
                <span className="relative">{s[lang]}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Only what everybody needs is in the open: the name, undo, and whether it is saved. The rest has a menu with words. */
function Header({ project, steps, onHistory, onPlay }: { project: VideoProject; steps: React.ReactNode; onHistory: () => void; onPlay: (() => void) | null }) {
  const { L, lang, setLang } = useLang();
  const { saved, past, future, undo, redo, update } = useStudio();
  const client = useIsClient();
  const slot = client ? document.getElementById("header-slot") : null;
  if (!slot) return null;
  const more: MenuItem[] = [
    ...(future.length ? [{ icon: Redo2, text: L("Redo what I undid", "বাতিল করাটি ফিরিয়ে আনুন"), run: redo }] : []),
    { icon: HistoryIcon, text: L("Earlier versions", "আগের সংস্করণ"), run: onHistory },
    { icon: CircleHelp, text: L("Help and a short tour", "সাহায্য ও ঘুরে দেখা"), run: openShortcuts },
    { icon: Search, text: L("Search everything", "সবকিছু খুঁজুন"), run: openFinder },
    { icon: Settings2, text: L("Settings", "সেটিংস"), href: "/settings" },
    { icon: Languages, text: lang === "en" ? "বাংলায় দেখুন" : "Use in English", lang: lang === "en" ? "bn" : "en", run: () => setLang(lang === "en" ? "bn" : "en") },
  ];
  return createPortal(
    <div className="flex h-[52px] items-start gap-1">
      <input aria-label={L("Video name", "ভিডিওর নাম")} maxLength={160} className="mt-1 mr-2 h-9 w-0 min-w-0 flex-1 truncate rounded-[3px_3px_10px_10px] bg-transparent px-2 text-[16.500px] font-[600] outline-none placeholder:font-[430] placeholder:text-moss hover:bg-card focus:bg-card-2 xl:max-w-64" value={project.name} onChange={(e) => update({ name: e.target.value }, "name")} placeholder={L("Untitled video", "নামহীন ভিডিও")} />
      {steps}
      <div className="mt-1 ml-auto flex items-center">
        <span role="status" className="px-2 text-[13.500px] whitespace-nowrap text-moss">
          {saved === "error" ? (
            <span className="flex items-center gap-1.5 text-coral"><CloudOff size={15} aria-hidden /> <span className="max-sm:sr-only">{L("Not saved. Storage may be full.", "সেভ হয়নি। জায়গা হয়তো শেষ।")}</span></span>
          ) : past.length ? (
            <span className="max-sm:sr-only">{saved === "saving" ? L("Saving", "সেভ হচ্ছে") : L("Saved", "সেভ আছে")}</span>
          ) : null}
        </span>
        {onPlay ? (
          <Button size="sm" icon={Play} onClick={onPlay} className="mx-1.5" title={L("Play the interactive video yourself", "ইন্টার‍্যাক্টিভ ভিডিওটি নিজে খেলে দেখুন")}>
            <span className="max-sm:sr-only">{L("Play it", "খেলুন")}</span>
          </Button>
        ) : null}
        <Button size="sm" tone="ghost" icon={Undo2} disabled={!past.length} onClick={undo} title={L("Takes back the last change (Ctrl Z)", "শেষ পরিবর্তনটি বাতিল করে (Ctrl Z)")}>
          {L("Undo", "আনডু")}
        </Button>
        <Menu icon={Ellipsis} label={L("More", "আরও")} items={more} />
      </div>
    </div>,
    slot,
  );
}
