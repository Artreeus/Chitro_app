"use client";
import { ArrowRight, ClipboardCopy, ClipboardPaste, KeyRound, WandSparkles, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { phrasesOf, tokenizeScript } from "@/lib/audio/align";
import { estimateRun, timingIsFresh } from "@/lib/ai/pipeline";
import { chatModePrompt } from "@/lib/ai/prompt";
import { useKeyStatus, useSettings, useUsage } from "@/lib/cloudflare/store";
import { opening, sentenceClip, themeSample } from "@/lib/demos";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { at } from "@/lib/site";
import { sceneClip } from "@/lib/studio/bench";
import { run, useRun } from "@/lib/studio/run";
import { useStudio } from "@/lib/studio/store";
import { GALLERY, getTheme } from "@/lib/themes/registry";
import { useSway } from "@/lib/ui/sway";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, Fold, Toggle, buttonClass, cx, toast } from "../ui";
import { Foot, hung } from "./Foot";
import { RunView } from "./RunView";
import { Shapes } from "./Shapes";
import { ThemeGrid } from "./ThemePicker";

/** Step 2 is chosen by eye: a shape, a style that already shows your words, and one button that makes it. */
export function StepLook({ project: p, onBack, onNext }: { project: VideoProject; onBack: () => void; onNext: () => void }) {
  const { L, N, lang } = useLang();
  const update = useStudio((s) => s.update);
  const { ready } = useKeyStatus();
  const { left } = useUsage();
  const { freeLock } = useSettings();
  const job = useRun();
  const cost = useMemo(() => estimateRun(p), [p]);
  const theme = getTheme(p.themeId);
  const sway = useSway<HTMLDivElement>({ length: 1.5, start: 3 });
  const n = (x: number) => N(Math.round(x).toLocaleString("en-US"));

  // Every style shows the opening of this very video.
  const made = p.scenes[0];
  const said = opening(p.script);
  const scene = useMemo(() => made ?? (said ? sentenceClip(said, GALLERY[0], p.aspect).scenes[0] : null), [made, said, p.aspect]);
  const preview = useMemo(() => (made ? sceneClip(p, 0) : said ? sentenceClip(said, theme, p.aspect) : themeSample(theme, p.language, p.aspect)), [made, p, said, theme]);

  const fresh = timingIsFresh(p);
  /** The words are the same and only the voice is new, so the scenes stay and just move to their new times. */
  const sameWords = useMemo(() => tokenizeScript(p.script).join(" ") === p.words.map((w) => w.text).join(" "), [p.script, p.words]);
  const keep = p.scenes.length > 0 && (fresh || sameWords);
  const go = async () => {
    if (!keep) return void (ready ? run.ai() : run.offline(false));
    if (fresh || (await run.retime())) onNext();
  };
  const follow = async () => {
    if (await run.retime()) onNext();
  };

  if (job.running && job.kind !== "script") return <RunView project={p} />;
  const failed = job.error && job.kind !== "script" ? job.error : null;
  const title = "mb-3 text-[17px] font-[620]";
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-x-16 px-4 pt-7 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:px-9">
        <div className="min-w-0">
          <h1 className="big text-[clamp(38px,5vw,70px)]">{L("How should it look?", "দেখতে কেমন হবে?")}</h1>
          {failed ? (
            <div role="alert" className="on-lime mt-5 flex max-w-[78ch] flex-wrap items-center gap-x-5 gap-y-3 rounded-[4px_4px_14px_14px] bg-coral px-5 py-3.5 text-ink">
              <p className="flex-1 basis-72">{failed[lang]}</p>
              {job.kind === "ai" ? <Button size="sm" tone="ink" icon={Zap} onClick={() => void run.offline(false)}>{L("Make it without AI", "AI ছাড়াই বানান")}</Button> : null}
            </div>
          ) : null}
          {p.scenes.length && !keep ? (
            <p className="mt-4 max-w-[64ch] text-[16px] leading-relaxed text-mist">
              {L("You changed the words, so the scenes will be made again. The old ones stay in Earlier versions. ", "আপনি কথা বদলেছেন, তাই দৃশ্যগুলো আবার তৈরি হবে। আগেরগুলো “আগের সংস্করণ”-এ থাকবে। ")}
              <button type="button" onClick={() => void follow()} className="cursor-pointer text-fog underline decoration-lime decoration-2 underline-offset-[5px] hover:text-lime">{L("Or keep my scenes as they are", "অথবা আমার দৃশ্যগুলোই রাখুন")}</button>
            </p>
          ) : null}
          <section className="mt-7">
            <h2 className={title}>{L("Where will you show it?", "কোথায় দেখাবেন?")}</h2>
            <Shapes value={[p.aspect]} onPick={(aspect) => update({ aspect })} />
          </section>
          <section className="mt-9">
            <h2 className={title}>{L("Pick a style. You can change it any time.", "একটি স্টাইল বাছুন। পরে যখন খুশি বদলাতে পারবেন।")}</h2>
            <ThemeGrid short={p.aspect === "16:9" ? 9 : 10} project={p} scene={scene} onPick={(themeId) => update({ themeId })} className={cx("gap-x-3.5 gap-y-4", p.aspect === "16:9" ? "grid-cols-2 max-sm:[&>li:nth-child(9):last-child]:hidden sm:grid-cols-3" : "grid-cols-3 max-sm:[&>li:nth-child(10):last-child]:hidden sm:grid-cols-5")} />
          </section>
          <Fold className="mt-10" title={L("Other ways to make it", "অন্যভাবে বানাতে চাইলে")} note={ready ? L("Without AI, or with ChatGPT, Claude or Gemini", "AI ছাড়া, অথবা ChatGPT, Claude বা Gemini দিয়ে") : L("With a free AI key, or with ChatGPT, Claude or Gemini", "ফ্রি AI কী দিয়ে, অথবা ChatGPT, Claude বা Gemini দিয়ে")}>
            <Ways project={p} />
          </Fold>
        </div>

        <div className="max-lg:hidden">
          <div className="sticky top-(--head) flex flex-col items-center">
            <div ref={sway} aria-hidden className="relative -mt-9 pt-16">
              <span className="absolute top-0 left-[17%] h-17 w-[3px] bg-line-2" />
              <span className="absolute top-0 right-[17%] h-17 w-[3px] bg-line-2" />
              <LiveCanvas project={preview} label="" className={cx("block rounded-[3px_3px_16px_16px] shadow-xl shadow-black/40", p.aspect === "9:16" ? "h-[440px]" : p.aspect === "1:1" ? "w-[310px]" : "w-[330px]")} />
            </div>
            <p className="mt-4 text-[17px] font-[620]">{theme.name[lang]}</p>
          </div>
        </div>
      </div>
      <Foot
        onBack={onBack}
        note={
          keep ? null : ready ? (
            freeLock && cost.total > left
              ? L("This is more than today's free AI allowance. A lighter model takes over if it fits.", "এটি আজকের ফ্রি AI সীমার চেয়ে বেশি। সম্ভব হলে হালকা মডেল কাজ চালাবে।")
              : L(`AI designs it with about ${n(cost.total)} of your ${n(left)} free Neurons left today.`, `AI সাজাবে, আজকের বাকি ${n(left)} ফ্রি নিউরন থেকে প্রায় ${n(cost.total)} লাগবে।`)
          ) : (
            L("Takes a second, and it is free.", "এক সেকেন্ড লাগে, পুরো ফ্রি।")
          )
        }
      >
        <Button tone="primary" size="lg" className={hung} icon={keep ? undefined : WandSparkles} onClick={() => void go()}>
          {keep ? <>{L("Next: see your video", "এরপর: ভিডিও দেখুন")} <ArrowRight size={20} aria-hidden /></> : L("Make my video", "আমার ভিডিও বানান")}
        </Button>
      </Foot>
    </div>
  );
}

/** The ways that need a key, a chat somewhere else, or a wish for something different. */
function Ways({ project: p }: { project: VideoProject }) {
  const { L, N, lang } = useLang();
  const { ready } = useKeyStatus();
  const [paste, setPaste] = useState("");
  const [listen, setListen] = useState(false);
  const fresh = timingIsFresh(p);
  const cost = useMemo(() => estimateRun(p), [p]);
  const canListen = ready && !!p.audioId && p.heardFor !== p.audioId;
  const prompt = useMemo(() => (fresh ? chatModePrompt(p, phrasesOf(p.words)) : ""), [p, fresh]);
  const copyPrompt = async () => {
    if (!fresh || (listen && canListen)) if (!(await run.timing(listen && canListen))) return;
    const now = useStudio.getState().project;
    if (!now) return;
    try {
      await navigator.clipboard.writeText(chatModePrompt(now, phrasesOf(now.words)));
      toast(L("Copied. Now paste it into ChatGPT, Claude or Gemini.", "কপি হয়েছে। এবার ChatGPT, Claude বা Gemini-তে পেস্ট করুন।"));
    } catch {
      toast(L("The browser blocked copying. Open “Show the text” and copy it by hand.", "ব্রাউজার কপি করতে দেয়নি। “লেখাটি দেখুন” খুলে হাতে কপি করুন।"), "error");
    }
  };
  const head = "text-[18px] font-[650]";
  const text = "mt-1.5 max-w-[58ch] text-[15.500px] leading-relaxed text-mist";
  return (
    <div className="grid gap-x-12 gap-y-10 pt-2 md:grid-cols-2">
      <div className="space-y-9">
        <section>
          <h3 className={head}>{L("Let AI design the scenes", "AI দিয়ে দৃশ্য সাজান")}</h3>
          <p className={text}>
            {p.audioId
              ? L("It listens to your recording, times every word, then designs each scene. Your words are never rewritten.", "এটি রেকর্ডিং শুনে প্রতিটি শব্দের সময় মেলায়, তারপর দৃশ্য সাজায়। আপনার কথা কখনও বদলায় না।")
              : L("It reads your words and designs each scene. Your words are never rewritten.", "এটি আপনার কথা পড়ে প্রতিটি দৃশ্য সাজায়। আপনার কথা কখনও বদলায় না।")}
          </p>
          {ready ? (
            <Button className="mt-4" icon={WandSparkles} onClick={() => void run.ai()}>{p.scenes.length ? L("Design it again with AI", "AI দিয়ে আবার সাজান") : L("Design it with AI", "AI দিয়ে সাজান")}</Button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/settings" className={buttonClass()}>
                <KeyRound size={17} aria-hidden /> {L("Add my free key", "আমার ফ্রি কী দিন")}
              </Link>
              <a href={at(lang, "/guide/cloudflare-key")} className="text-[15px] text-mist underline decoration-line-2 decoration-2 underline-offset-[5px] hover:text-fog hover:decoration-lime">{L("How do I get one?", "কী পাব কীভাবে?")}</a>
            </div>
          )}
        </section>
        {ready || p.scenes.length ? (
          <section>
            <h3 className={head}>{L("Quick, without AI", "ঝটপট, AI ছাড়া")}</h3>
            <p className={text}>{L("Finds the questions, numbers and lists in your words and gives each a scene. It works without the internet.", "আপনার কথার প্রশ্ন, সংখ্যা আর তালিকা খুঁজে প্রতিটির জন্য দৃশ্য বানায়। ইন্টারনেট ছাড়াও চলে।")}</p>
            <Button className="mt-4" icon={Zap} onClick={() => void run.offline(false)}>{p.scenes.length ? L("Make the scenes again", "দৃশ্যগুলো আবার বানান") : L("Make it without AI", "AI ছাড়াই বানান")}</Button>
          </section>
        ) : null}
      </div>
      <section>
        <h3 className={head}>{L("Ask ChatGPT, Claude or Gemini", "ChatGPT, Claude বা Gemini-কে বলুন")}</h3>
        <ol className="mt-3 space-y-5 text-[15.500px] leading-relaxed text-mist">
          <li>
            <p>{L("1. Copy this text and send it to the chat.", "১. এই লেখাটি কপি করে চ্যাটে পাঠান।")}</p>
            {canListen ? <Toggle checked={listen} onChange={setListen} label={L("Listen to my recording first, for exact times", "নিখুঁত সময়ের জন্য আগে রেকর্ডিং শুনুন")} hint={L(`About ${Math.round(cost.listen)} Neurons`, `প্রায় ${N(Math.round(cost.listen))} নিউরন`)} /> : null}
            <Button icon={ClipboardCopy} className="mt-2.5" onClick={() => void copyPrompt()}>{L("Copy the text", "লেখাটি কপি করুন")}</Button>
            {prompt ? (
              <details className="mt-2.5 text-[14.500px]">
                <summary className="cursor-pointer text-moss hover:text-mist">{L("Show the text", "লেখাটি দেখুন")}</summary>
                <textarea readOnly className="field mt-2 h-44 font-mono text-xs" value={prompt} aria-label={L("Text for the chat", "চ্যাটের জন্য লেখা")} onFocus={(e) => e.target.select()} />
              </details>
            ) : null}
          </li>
          <li>
            <p>{L("2. Copy its whole answer and paste it here.", "২. পুরো উত্তরটি কপি করে এখানে পেস্ট করুন।")}</p>
            <textarea className="field mt-2.5 h-24 font-mono text-xs" value={paste} onChange={(e) => setPaste(e.target.value)} aria-label={L("The answer of the chat", "চ্যাটের উত্তর")} />
            <Button tone={paste.trim() ? "primary" : "soft"} icon={ClipboardPaste} className="mt-2.5" disabled={!paste.trim()} onClick={() => void run.json(paste, 3)}>{L("Use this answer", "এই উত্তর ব্যবহার করুন")}</Button>
          </li>
        </ol>
      </section>
    </div>
  );
}
