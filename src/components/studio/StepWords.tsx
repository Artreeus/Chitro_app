"use client";
import { ArrowRight, FileUp, Mic, RefreshCw, TextCursorInput, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { timeFromScript, tokenizeScript } from "@/lib/audio/align";
import { loadVoice } from "@/lib/audio/mix";
import { explain } from "@/lib/cloudflare/errors";
import { useKeyStatus } from "@/lib/cloudflare/store";
import { opening, sentenceClip, themeSample } from "@/lib/demos";
import { clock } from "@/lib/format";
import { useSettled } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { IDEAS } from "@/lib/sayings";
import type { VideoProject } from "@/lib/schema";
import { attachVoice, run, useRun } from "@/lib/studio/run";
import { useStudio } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { useSway } from "@/lib/ui/sway";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, Segmented, cx, toast } from "../ui";
import { Foot, hung } from "./Foot";
import { Recorder } from "./Recorder";
import { VoiceStrip } from "./VoiceStrip";

const ENOUGH = 3;

/** Step 1 asks for one thing only: the words. A voice is offered, and never needed. */
export function StepWords({ project: p, onNext }: { project: VideoProject; onNext: () => void }) {
  const { L, N, lang } = useLang();
  const update = useStudio((s) => s.update);
  const { ready } = useKeyStatus();
  const job = useRun();
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState(false);
  const [langTouched, setLangTouched] = useState(false);
  const theme = getTheme(p.themeId);
  const load = useCallback(() => loadVoice(p.audioId), [p.audioId]);
  const sway = useSway<HTMLDivElement>({ length: 1.5, start: -4 });

  const words = useMemo(() => tokenizeScript(p.script).length, [p.script]);
  const reading = useMemo(() => (words ? timeFromScript(p.script).duration : 0), [p.script, words]);
  const pace = p.audioId && reading ? reading / p.duration : 1;

  // With a mouse and keyboard you can start typing at once. On a phone the keyboard would hide the page.
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches && !box.current?.value) box.current?.focus({ preventScroll: true });
  }, []);

  const add = async (blob: Blob | undefined | null, name: string) => {
    if (!blob) return;
    setBusy(true);
    try {
      await attachVoice(blob, name);
    } catch (e) {
      toast(explain(e)[lang], "error");
    } finally {
      setBusy(false);
    }
  };
  const setScript = (script: string) => {
    const bn = script.match(/[\u0980-\u09FF]/g)?.length ?? 0;
    const en = script.match(/[a-z]/gi)?.length ?? 0;
    const guess = bn > en ? "bn" : en > 12 ? "en" : p.language;
    update({ script, ...(langTouched ? {} : { language: guess }) }, "script");
  };
  const next = () => {
    if (words >= ENOUGH) return onNext();
    box.current?.focus();
    toast(L("Write at least three words first.", "আগে অন্তত তিনটি শব্দ লিখুন।"));
  };

  // The poster beside the box says your first sentence while you type.
  const first = useSettled(opening(p.script), 350);
  const preview = useMemo(() => (first ? sentenceClip(first, theme, p.aspect) : themeSample(theme, p.language, p.aspect)), [first, theme, p.language, p.aspect]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-x-16 px-4 pt-7 pb-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:px-9">
        <div className="min-w-0">
          <h1 className="big text-[clamp(38px,5vw,70px)]">{L("What do you want to say?", "কী বলতে চান?")}</h1>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-mist">{L("Write it the way you would say it. Every sentence becomes a moving picture.", "যেভাবে বলবেন সেভাবেই লিখুন। প্রতিটি বাক্য একটি চলমান ছবি হয়ে যাবে।")}</p>
          <div className="panel mt-6 pt-[5px] has-[textarea:focus]:before:bg-lime">
            <textarea
              ref={box}
              className="block min-h-[210px] w-full resize-y bg-transparent px-5 py-5 text-[20px] leading-[1.7] outline-none placeholder:text-moss sm:px-6"
              lang={p.language}
              aria-label={L("The words of your video", "আপনার ভিডিওর কথা")}
              required
              value={p.script}
              onChange={(e) => setScript(e.target.value)}
              placeholder={L("Write or paste your words here", "এখানে আপনার কথা লিখুন বা পেস্ট করুন")}
            />
            <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-3 text-[14.500px] text-moss sm:px-6">
              <span className="tabular-nums">
                {words ? L(`${words} words, about ${clock(p.audioId ? p.duration : reading)}`, `${N(words)} শব্দ, প্রায় ${N(clock(p.audioId ? p.duration : reading))}`) : L("No words yet", "এখনও কিছু লেখা নেই")}
              </span>
              <span className="flex items-center gap-2.5">
                {L("Language", "ভাষা")}
                <Segmented label={L("Language of the video", "ভিডিওর ভাষা")} value={p.language} onChange={(language) => { setLangTouched(true); update({ language }); }} options={[{ value: "en", label: "English" }, { value: "bn", label: "বাংলা" }]} />
              </span>
            </div>
          </div>
          {p.audioId && !p.script.trim() ? (
            <Button icon={TextCursorInput} className="mt-3" disabled={!ready || job.running} busy={job.running && job.kind === "script"} title={ready ? undefined : L("Needs your free Cloudflare key", "আপনার ফ্রি Cloudflare কী লাগবে")} onClick={async () => { if (await run.script()) toast(L("The words are written. Check them for mistakes.", "কথাগুলো লেখা হয়েছে। ভুল আছে কি না দেখে নিন।")); }}>
              {L("Write the words from my recording", "আমার রেকর্ডিং শুনে লিখে দিন")}
            </Button>
          ) : null}
          {job.error && job.kind === "script" ? <p role="alert" className="mt-3 text-coral">{job.error[lang]}</p> : null}
          {p.audioId && words > 5 && (pace > 1.8 || pace < 0.45) ? (
            <p className="mt-3 text-[15px] text-coral">
              {pace > 1
                ? L("These words look longer than the recording. Is the last part missing from the sound?", "লেখাটি রেকর্ডিংয়ের চেয়ে লম্বা মনে হচ্ছে। অডিওতে শেষ অংশ বাদ পড়েনি তো?")
                : L("These words look shorter than the recording. Did you paste all of them?", "লেখাটি রেকর্ডিংয়ের চেয়ে ছোট মনে হচ্ছে। পুরোটা দিয়েছেন তো?")}
            </p>
          ) : null}
          {!p.script.trim() && !p.audioId ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[15.500px] text-mist">{L("Just trying it out? Use one of these:", "শুধু দেখতে চান? এগুলোর একটি নিন:")}</span>
              {IDEAS[p.language].map((x) => (
                <Button key={x.name} size="sm" lang={p.language} onClick={() => setScript(x.text)}>{x.name}</Button>
              ))}
            </div>
          ) : null}

          <section
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; void add(f, f?.name ?? ""); }}
            className={cx("mt-9 rounded-[0_0_18px_18px] transition-colors", drag && "bg-lime text-ink")}
          >
            <input ref={file} type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; void add(f, f?.name ?? ""); e.target.value = ""; }} />
            {p.audioId ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="big text-[28px]">{L("Your voice", "আপনার কণ্ঠ")}</h2>
                  <span className="flex">
                    <Button tone="ghost" size="sm" icon={RefreshCw} onClick={() => file.current?.click()}>{L("Use another file", "অন্য ফাইল দিন")}</Button>
                    <Button tone="ghost" size="sm" icon={Trash2} onClick={() => update({ audioId: null, envelope: [], heard: [], heardFor: "" })}>{L("Remove", "সরান")}</Button>
                  </span>
                </div>
                <VoiceStrip key={p.audioId} load={load} envelope={p.envelope} duration={p.duration} />
              </>
            ) : (
              <>
                <h2 className="big text-[28px]">{L("Add your voice, if you like", "চাইলে নিজের কণ্ঠ দিন")}</h2>
                <p className={cx("mt-2 max-w-[60ch] text-[15.500px] leading-relaxed", drag ? "text-ink/80" : "text-mist")}>{L("You can skip this. Without a voice, the words move at reading speed, with music.", "এটি বাদ দিতে পারেন। কণ্ঠ না দিলে কথাগুলো পড়ার গতিতে চলবে, সঙ্গে মিউজিক।")}</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button icon={Mic} onClick={() => setRecord(true)}>{L("Record my voice", "কণ্ঠ রেকর্ড করুন")}</Button>
                  <Button icon={FileUp} busy={busy} onClick={() => file.current?.click()}>{L("Choose a sound file", "অডিও ফাইল দিন")}</Button>
                </div>
              </>
            )}
          </section>
          {p.scenes.length ? null : (
            <p className="mt-9 text-[15.500px] text-mist">
              {L("No idea what to write? ", "কী লিখবেন ভাবছেন? ")}
              <Link href="/templates" className="text-fog underline decoration-lime decoration-2 underline-offset-[5px] hover:text-lime">{L("Begin with a finished video", "তৈরি একটি ভিডিও দিয়ে শুরু করুন")}</Link>
              {L(" and change its words.", " আর তার লেখা বদলে নিন।")}
            </p>
          )}
        </div>

        <div aria-hidden className="flex items-start justify-center max-lg:hidden">
          <div ref={sway} className="relative -mt-9 pt-16">
            <span className="absolute top-0 left-[17%] h-17 w-[3px] bg-line-2" />
            <span className="absolute top-0 right-[17%] h-17 w-[3px] bg-line-2" />
            <LiveCanvas project={preview} label="" className={cx("block rounded-[3px_3px_16px_16px] shadow-xl shadow-black/40", p.aspect === "9:16" ? "h-[440px]" : p.aspect === "1:1" ? "w-[310px]" : "w-[330px]")} />
          </div>
        </div>
      </div>
      <Foot>
        <Button tone={words >= ENOUGH ? "primary" : "soft"} size="lg" className={hung} disabled={busy} onClick={next}>
          {L("Next: choose a look", "এরপর: লুক বাছুন")} <ArrowRight size={20} aria-hidden />
        </Button>
      </Foot>
      <Recorder open={record} onClose={() => setRecord(false)} script={p.script} onDone={(b, n) => void add(b, n)} />
    </div>
  );
}
