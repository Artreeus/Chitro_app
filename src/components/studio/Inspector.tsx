"use client";
import { ImagePlus, Minus, Play, Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { explain } from "@/lib/cloudflare/errors";
import { useLang } from "@/lib/i18n";
import { prepareImage } from "@/lib/images";
import { CAPTION_INFO, ENERGY_INFO, MUSIC_INFO, TRANSITION_INFO } from "@/lib/labels";
import { CAPTION_STYLES, ENERGIES, MUSIC_MOODS, TRANSITIONS, type AudioMix, type CaptionStyle, type ProjectOptions, type Scene, type VideoProject } from "@/lib/schema";
import { putImage } from "@/lib/storage/db";
import { bench, useBench, useWanted } from "@/lib/studio/bench";
import { player } from "@/lib/studio/player";
import { useStudio } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { Button, Field, Fold, IconButton, Segmented, Slider, Tabs, Toggle, cx, toast } from "../ui";
import { ScenePanel } from "./ScenePanel";
import { Shapes } from "./Shapes";
import { ThemeGrid } from "./ThemePicker";

export function Inspector({ project: p }: { project: VideoProject }) {
  const { L } = useLang();
  const selected = useStudio((s) => s.selected);
  const tab = useBench((b) => b.tab);
  const scene = p.scenes.find((s) => s.id === selected) ?? p.scenes[0];
  return (
    <div className="flex min-h-0 flex-col rounded-b-[18px] bg-card">
      <Tabs full label={L("What to change", "কী বদলাবেন")} value={tab} onChange={bench.tab} className="mx-0! shrink-0 px-0!" options={[{ value: "scene", label: L("This scene", "এই দৃশ্য") }, { value: "look", label: L("Look", "লুক") }, { value: "captions", label: L("Captions", "ক্যাপশন") }, { value: "sound", label: L("Music", "মিউজিক") }]} />
      <div key={tab} className="min-h-0 flex-1 overflow-y-auto p-5">
        {tab === "scene" && scene ? <ScenePanel key={scene.id} project={p} scene={scene} /> : null}
        {tab === "look" ? <LookPanel project={p} scene={scene} /> : null}
        {tab === "captions" ? <CaptionPanel project={p} /> : null}
        {tab === "sound" ? <SoundPanel project={p} /> : null}
      </div>
    </div>
  );
}

const HEAD = "mb-2 text-[14px] font-medium text-mist";

/* ------------------------------------------------------------------- look */

function useOptions(p: VideoProject) {
  const update = useStudio((s) => s.update);
  return {
    opt: (patch: Partial<ProjectOptions>, tag?: string) => update((x) => ({ options: { ...x.options, ...patch } }), tag),
    mix: (patch: Partial<AudioMix>, tag?: string) => update((x) => ({ mix: { ...x.mix, ...patch } }), tag),
    update,
    p,
  };
}

function LookPanel({ project: p, scene }: { project: VideoProject; scene?: Scene }) {
  const { L, lang } = useLang();
  const { opt, update } = useOptions(p);
  const logo = useRef<HTMLInputElement>(null);
  const cuts = p.scenes.slice(1).map((s) => s.transition);
  const same = cuts.length && cuts.every((c) => c === cuts[0]) ? cuts[0] : null;
  const signature = getTheme(p.themeId).motion.cut;
  const box = useRef<HTMLDivElement>(null);
  useWanted(box);
  return (
    <div ref={box} className="space-y-6">
      <div>
        <p className={HEAD}>{L("Style of the whole video", "পুরো ভিডিওর স্টাইল")}</p>
        <ThemeGrid short={6} project={p} scene={scene} onPick={(themeId) => update({ themeId })} />
      </div>
      <div>
        <p className={HEAD}>{L("Shape", "আকার")}</p>
        <Shapes tight value={[p.aspect]} onPick={(aspect) => update({ aspect })} />
      </div>
      <Field label={L("Your name or channel, shown small", "আপনার নাম বা চ্যানেল, ছোট করে দেখাবে")}>
        <input data-field="handle" className="field" maxLength={60} value={p.options.handle} onChange={(e) => opt({ handle: e.target.value }, "handle")} placeholder="@yourchannel" />
      </Field>
      <div className="flex items-center gap-2">
        <input ref={logo} type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            opt({ logoId: await putImage(await prepareImage(f), f.name) });
          } catch (err) {
            toast(explain(err)[lang], "error");
          }
        }} />
        <Button size="sm" icon={ImagePlus} onClick={() => logo.current?.click()}>
          {p.options.logoId ? L("Replace logo", "লোগো বদলান") : L("Add your logo", "আপনার লোগো দিন")}
        </Button>
        {p.options.logoId ? <IconButton icon={Trash2} label={L("Remove logo", "লোগো সরান")} onClick={() => opt({ logoId: null })} /> : null}
      </div>
      <Fold title={L("More", "আরও")} note={L("Movement, colour, how scenes change", "গতি, রং, দৃশ্য বদলের ধরন")}>
        <div className="space-y-4">
          <Field label={L("Movement", "গতি")}>
            <Segmented full label={L("Movement", "গতি")} value={p.options.energy} onChange={(energy) => opt({ energy })} options={ENERGIES.map((e) => ({ value: e, label: ENERGY_INFO[e][lang] }))} />
          </Field>
          <Field label={L("How scenes change", "দৃশ্য যেভাবে বদলায়")}>
            <select className="field h-10" value={same ?? ""} onChange={(e) => update((x) => ({ scenes: x.scenes.map((s) => ({ ...s, transition: e.target.value as Scene["transition"] })) }))}>
              {same ? null : <option value="" disabled>{L("Mixed", "মিশ্র")}</option>}
              {TRANSITIONS.map((t) => (
                <option key={t} value={t}>{t === signature ? L(`${TRANSITION_INFO[t].en} (made for this style)`, `${TRANSITION_INFO[t].bn} (এই স্টাইলের জন্য)`) : TRANSITION_INFO[t][lang]}</option>
              ))}
            </select>
          </Field>
          <Field label={L("Main colour", "মূল রং")}>
            <span className="flex gap-2">
              <input type="color" aria-label={L("Pick a colour", "রং বাছুন")} className="h-10 w-14 cursor-pointer rounded-[4px_4px_12px_12px] bg-ink-deep p-1" value={p.options.accent ?? getTheme(p.themeId).palette.accent.slice(0, 7)} onChange={(e) => opt({ accent: e.target.value }, "accent")} />
              <Button disabled={!p.options.accent} onClick={() => opt({ accent: null })}>{L("Back to the style's colour", "স্টাইলের রঙে ফিরুন")}</Button>
            </span>
          </Field>
          <Toggle checked={p.options.particles} onChange={(particles) => opt({ particles })} label={L("Floating particles", "ভাসমান কণা")} />
          <Toggle checked={p.options.progressBar} onChange={(progressBar) => opt({ progressBar })} label={L("Bar that shows how much is left", "কতটা বাকি তা দেখানো বার")} />
          {p.envelope.length ? <Toggle checked={p.options.waveform} onChange={(waveform) => opt({ waveform })} label={L("Voice wave", "কণ্ঠের ঢেউ")} /> : null}
        </div>
      </Fold>
    </div>
  );
}

/* --------------------------------------------------------------- captions */

export function CaptionSample({ style, bn }: { style: CaptionStyle; bn: boolean }) {
  const [a, b] = bn ? ["আপনার", "কথা"] : ["Your", "words"];
  switch (style) {
    case "karaoke":
      return <><span className="text-lime">{a}</span><span>{b}</span></>;
    case "pill":
      return <><span className="rounded-md bg-lime px-1.5 text-ink">{a}</span><span>{b}</span></>;
    case "pop":
      return <><span className="text-lg font-extrabold">{a}</span><span className="text-lg font-extrabold text-lime">{b}</span></>;
    case "classic":
      return <span className="rounded bg-black/70 px-2 py-0.5 text-sm font-medium">{a} {b}</span>;
    case "reveal":
      return <><span>{a}</span><span className="translate-y-1 opacity-40">{b}</span></>;
    case "word":
      return <span className="-rotate-3 text-2xl font-extrabold text-lime">{b}</span>;
    case "boxed":
      return <><span className="-translate-y-0.5 rounded-md bg-lime px-1.5 text-ink">{a}</span><span className="rounded-md bg-black/70 px-1.5">{b}</span></>;
    case "glow":
      return <><span className="text-lime [text-shadow:0_0_12px_currentColor]">{a}</span><span className="opacity-60">{b}</span></>;
  }
}

function CaptionPanel({ project: p }: { project: VideoProject }) {
  const { L, lang } = useLang();
  const { opt, update } = useOptions(p);
  const nudge = (by: number) => update((x) => ({ words: x.words.map((w) => ({ ...w, start: Math.max(0, w.start + by), end: Math.max(0.02, w.end + by) })) }), "nudge");
  const box = useRef<HTMLDivElement>(null);
  useWanted(box);
  return (
    <div ref={box} className="space-y-6">
      <Toggle checked={p.options.captions} onChange={(captions) => opt({ captions })} label={L("Show the spoken words", "বলা কথাগুলো দেখান")} hint={L("They light up one by one, in time with the voice", "কণ্ঠের সঙ্গে একে একে জ্বলে ওঠে")} />
      <div>
        <p className={HEAD}>{L("Style", "ধরন")}</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={L("Caption style", "ক্যাপশনের ধরন")}>
          {CAPTION_STYLES.map((c) => {
            const on = p.options.captionStyle === c;
            return (
              <button key={c} type="button" role="radio" aria-checked={on} onClick={() => opt({ captionStyle: c, captions: true })} className={cx("cursor-pointer rounded-[4px_4px_14px_14px] p-3 text-center outline-[3px] transition-colors", on ? "bg-ink-deep outline-lime" : "bg-ink-deep outline-transparent hover:bg-card-2")}>
                <span className="flex h-10 items-center justify-center gap-1.5 font-semibold">
                  <CaptionSample style={c} bn={p.language === "bn"} />
                </span>
                <span className="text-[13.500px] text-mist">{CAPTION_INFO[c][lang]}</span>
              </button>
            );
          })}
        </div>
      </div>
      <Fold title={L("Fix the words or the timing", "লেখা বা সময় ঠিক করুন")} note={L("A spelling mistake, or captions that come too early", "বানান ভুল, অথবা ক্যাপশন আগে-পরে এলে")}>
        <div className="space-y-5">
          <Field label={L("Caption words", "ক্যাপশনের লেখা")} hint={L("Correct it here, then press “Update the video” at the top. Nothing is sent anywhere.", "এখানে ঠিক করে ওপরের “ভিডিও আপডেট করুন” চাপুন। কিছুই কোথাও পাঠানো হয় না।")}>
            <textarea data-field="script" lang={p.language} className="field min-h-44 leading-relaxed" value={p.script} onChange={(e) => update({ script: e.target.value }, "script")} />
          </Field>
          <div>
            <p className={HEAD}>{L("Move all captions a little", "সব ক্যাপশন একটু সরান")}</p>
            <div className="flex gap-2">
              <Button icon={Minus} onClick={() => nudge(-0.05)}>{L("Earlier", "আগে")}</Button>
              <Button icon={Plus} onClick={() => nudge(0.05)}>{L("Later", "পরে")}</Button>
            </div>
          </div>
        </div>
      </Fold>
    </div>
  );
}

/* ------------------------------------------------------------------ sound */

function SoundPanel({ project: p }: { project: VideoProject }) {
  const { L, lang } = useLang();
  const { mix } = useOptions(p);
  const m = p.mix;
  return (
    <div className="space-y-6">
      <div>
        <p className={HEAD}>{L("Music, free to use anywhere", "মিউজিক, সবখানে ফ্রি ব্যবহার করা যায়")}</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={L("Music", "মিউজিক")}>
          {MUSIC_MOODS.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={m.music === k} onClick={() => mix({ music: k })} className={cx("h-11 cursor-pointer rounded-[4px_4px_12px_12px] text-[15px] transition-colors", m.music === k ? "bg-lime font-[650] text-ink" : "bg-ink-deep text-mist hover:bg-card-2 hover:text-fog")}>
              {MUSIC_INFO[k][lang]}
            </button>
          ))}
        </div>
        <Button size="sm" tone="ghost" icon={Play} className="mt-2 -ml-2" onClick={() => { player.seek(0); player.play(); }}>{L("Listen from the start", "শুরু থেকে শুনুন")}</Button>
      </div>
      {m.music !== "none" ? <Slider label={L("How loud is the music?", "মিউজিক কতটা জোরে?")} value={m.musicVolume} onChange={(musicVolume) => mix({ musicVolume }, "music")} /> : null}
      {p.audioId ? <Slider label={L("How loud is your voice?", "আপনার কণ্ঠ কতটা জোরে?")} value={m.voiceVolume} max={1.5} onChange={(voiceVolume) => mix({ voiceVolume }, "voice")} /> : null}
      <Fold title={L("More", "আরও")} note={p.audioId ? L("Clearer voice, sound effects", "পরিষ্কার কণ্ঠ, সাউন্ড ইফেক্ট") : L("Sound effects", "সাউন্ড ইফেক্ট")}>
        <div className="space-y-3">
          {p.audioId ? <Toggle checked={m.polish} onChange={(polish) => mix({ polish })} label={L("Studio voice", "স্টুডিও কণ্ঠ")} hint={L("Evens out loudness and removes rumble", "আওয়াজ সমান করে, গুমগুম শব্দ কমায়")} /> : null}
          {p.audioId && m.music !== "none" ? <Toggle checked={m.ducking} onChange={(ducking) => mix({ ducking })} label={L("Lower music while you speak", "কথা বলার সময় মিউজিক কমান")} /> : null}
          <Toggle checked={m.sfx} onChange={(sfx) => mix({ sfx })} label={L("Sounds when scenes change", "দৃশ্য বদলের শব্দ")} />
          {m.sfx ? <Slider label={L("How loud are they?", "সেগুলো কতটা জোরে?")} value={m.sfxVolume} onChange={(sfxVolume) => mix({ sfxVolume }, "sfx")} /> : null}
        </div>
      </Fold>
    </div>
  );
}
