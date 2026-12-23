"use client";
import { ArrowRight, ClipboardCopy, Music, Palette, PencilLine, TextCursorInput, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { LLM_MODELS } from "@/lib/cloudflare/models";
import { clock } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { MUSIC_INFO } from "@/lib/labels";
import type { VideoProject } from "@/lib/schema";
import { bench } from "@/lib/studio/bench";
import { scenesToJson } from "@/lib/studio/json";
import { run, useRun } from "@/lib/studio/run";
import { useStudio } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { Button, Fold, toast } from "../ui";
import { Foot, hung } from "./Foot";
import { Player } from "./Player";
import { SceneStrip } from "./SceneStrip";
import { ThemeDrawer } from "./ThemePicker";

/** Step 3 only shows the video and asks whether it is right. Each wish has its own line. */
export function StepPreview({ project: p, onBack, onWords, onEdit, onNext }: { project: VideoProject; onBack: () => void; onWords: () => void; onEdit: () => void; onNext: () => void }) {
  const { L, N, lang } = useLang();
  const update = useStudio((s) => s.update);
  const job = useRun();
  const [looks, setLooks] = useState(false);
  const apart = job.matched !== null && job.method === "whisper" && job.matched < 0.5;
  const edit = (tab: "scene" | "sound") => {
    bench.tab(tab);
    onEdit();
  };
  const wishes: { icon: LucideIcon; name: string; note: string; run: () => void }[] = [
    { icon: PencilLine, name: L("Change words or pictures", "লেখা বা ছবি বদলান"), note: L("Click what you want to change and type", "যা বদলাতে চান তাতে ক্লিক করে লিখুন"), run: () => edit("scene") },
    { icon: Palette, name: L("Try another look", "অন্য লুক দেখুন"), note: L(`Now: ${getTheme(p.themeId).name.en}`, `এখন: ${getTheme(p.themeId).name.bn}`), run: () => setLooks(true) },
    { icon: Music, name: L("Change the music", "মিউজিক বদলান"), note: L(`Now: ${MUSIC_INFO[p.mix.music].en}`, `এখন: ${MUSIC_INFO[p.mix.music].bn}`), run: () => edit("sound") },
    { icon: TextCursorInput, name: L("Say something else", "অন্য কথা লিখুন"), note: L("Back to your words, then make it again", "আপনার কথায় ফিরে যান, তারপর আবার বানান"), run: onWords },
  ];
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-7 pb-10 sm:px-6 lg:px-9">
        <h1 className="big text-[clamp(38px,5vw,70px)]">{L("Here is your video", "এই যে আপনার ভিডিও")}</h1>
        {apart ? (
          <p role="alert" className="mt-5 max-w-[80ch] rounded-[4px_4px_14px_14px] bg-coral px-5 py-3 text-ink">{L("The recording and the words look quite different. Check in step 1 that both belong together.", "রেকর্ডিং আর লেখা বেশ আলাদা মনে হচ্ছে। ধাপ ১-এ দেখুন দুটি একই কথার কি না।")}</p>
        ) : null}
        {job.notes.length ? (
          <ul className="mt-4 max-w-[80ch] space-y-1 text-[15px] text-mist">
            {job.notes.map((n, i) => <li key={i}>{n[lang]}</li>)}
          </ul>
        ) : null}
        <div className="mt-6 grid grid-cols-1 items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Player project={p} />
          <section aria-labelledby="wishes">
            <h2 id="wishes" className="mb-3 text-[17px] font-[620]">{L("Want to change something?", "কিছু বদলাতে চান?")}</h2>
            <ul className="border-t-[5px] border-line-2">
              {wishes.map(({ icon: Icon, name, note, run: act }) => (
                <li key={name} className="border-b border-line last:border-0">
                  <button type="button" onClick={act} className="group flex w-full cursor-pointer items-center gap-4 py-4 text-left">
                    <Icon size={23} aria-hidden className="shrink-0 text-lime transition-transform duration-300 ease-(--ease-spring) group-hover:-rotate-8 group-hover:scale-115" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-[620]">{name}</span>
                      <span className="block truncate text-[14.500px] text-mist">{note}</span>
                    </span>
                    <ArrowRight size={18} aria-hidden className="shrink-0 text-moss transition-transform duration-300 ease-(--ease-spring) group-hover:translate-x-1.5 group-hover:text-lime" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className="mt-10">
          <h2 className="mb-3 text-[17px] font-[620]">
            {L(`${p.scenes.length} scenes, ${clock(p.duration)}`, `${N(p.scenes.length)}টি দৃশ্য, ${N(clock(p.duration))}`)}
            <span className="ml-3 text-[15px] font-[430] text-mist">{L("Click one to see it.", "দেখতে একটিতে ক্লিক করুন।")}</span>
          </h2>
          <SceneStrip project={p} onPick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        </section>
        <Raw project={p} />
      </div>
      <Foot onBack={onBack}>
        <Button size="lg" className={`${hung} max-sm:px-4!`} onClick={() => edit("scene")}>{L("Edit it", "এডিট করুন")}</Button>
        <Button tone="primary" size="lg" className={`${hung} max-sm:px-4!`} onClick={onNext}>
          {L("Download", "ডাউনলোড")} <ArrowRight size={20} aria-hidden className="max-sm:hidden" />
        </Button>
      </Foot>
      <ThemeDrawer open={looks} onClose={() => setLooks(false)} project={p} onPick={(themeId) => update({ themeId })} />
    </div>
  );
}

/** The scenes as text, and what the last run did. For those who like to look under the hood. */
function Raw({ project: p }: { project: VideoProject }) {
  const { L, N, lang } = useLang();
  const job = useRun();
  const [draft, setDraft] = useState<string | null>(null);
  const json = draft ?? scenesToJson(p.scenes);
  const wrong = job.error && job.kind === "json" ? job.error : null;
  const apply = async () => {
    if (await run.json(json, 3)) {
      setDraft(null);
      toast(L("Scenes updated.", "দৃশ্য আপডেট হয়েছে।"));
    }
  };
  return (
    <Fold className="mt-10" open={draft !== null} title={L("For experts: the scenes as JSON", "অভিজ্ঞদের জন্য: দৃশ্যগুলো JSON আকারে")} note={L("Most people never need this", "বেশির ভাগ মানুষের এটি লাগে না")}>
      <p className="text-[15px] text-mist">
        {L("Edit it or paste a new version. Small mistakes are repaired and every scene is checked.", "এখানে এডিট করুন বা নতুন JSON পেস্ট করুন। ছোট ভুল ঠিক করে নেওয়া হয়, প্রতিটি দৃশ্য যাচাই হয়।")}
        {job.matched !== null && job.method === "whisper" ? ` ${L(`${Math.round(job.matched * 100)}% of the words were heard in the recording.`, `রেকর্ডিংয়ে ${N(Math.round(job.matched * 100))}% শব্দ শোনা গেছে।`)}` : ""}
        {job.models.length ? ` ${job.models.map((m) => LLM_MODELS.find((x) => x.id === m)?.label ?? m).join(", ")}.` : ""}
      </p>
      <textarea spellCheck={false} aria-label={L("Scene JSON", "দৃশ্যের JSON")} className="field mt-3 h-80 font-mono text-xs leading-relaxed" value={json} onChange={(e) => setDraft(e.target.value)} />
      {wrong ? <p role="alert" className="mt-2 text-coral">{wrong[lang]}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button tone="primary" disabled={draft === null || job.running} onClick={() => void apply()}>{L("Check and apply", "যাচাই করে বসান")}</Button>
        {draft !== null ? <Button onClick={() => setDraft(null)}>{L("Discard changes", "পরিবর্তন বাদ দিন")}</Button> : null}
        <Button tone="ghost" icon={ClipboardCopy} className="sm:ml-auto" onClick={() => void navigator.clipboard.writeText(json).then(() => toast(L("Copied.", "কপি হয়েছে।")))}>{L("Copy", "কপি")}</Button>
      </div>
    </Fold>
  );
}
