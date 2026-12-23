"use client";
import { Check, ImagePlus, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IMAGE_COST, generateImage } from "@/lib/cloudflare/client";
import { explain } from "@/lib/cloudflare/errors";
import { useKeyStatus } from "@/lib/cloudflare/store";
import { useBlobUrl } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { prepareImage } from "@/lib/images";
import { itemIcon } from "@/lib/iconWords";
import { LAYOUT_INFO, TRANSITION_INFO } from "@/lib/labels";
import { LINKED, SURPRISES, isPlayable, safeUrl } from "@/lib/play/state";
import { cardFits } from "@/lib/renderer/picture";
import { DIMENSIONS, TRANSITIONS, type LayoutKind, type Scene, type VideoProject } from "@/lib/schema";
import { getImage, putImage } from "@/lib/storage/db";
import { sceneClip, useWanted } from "@/lib/studio/bench";
import { run, useRun } from "@/lib/studio/run";
import { moveCut, useStudio } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, Field, Fold, IconButton, Segmented, cx, toast } from "../ui";
import { IconByName, IconPicker } from "./IconPicker";
import { SceneTypes } from "./SceneTypes";

export function ScenePanel({ project: p, scene: s }: { project: VideoProject; scene: Scene }) {
  const { L, N, lang } = useLang();
  const { updateScene, update } = useStudio();
  const { ready } = useKeyStatus();
  const redoing = useRun((r) => r.scene);
  const box = useRef<HTMLDivElement>(null);
  /** Which icon is being chosen: the scene's own, or that of one item. */
  const [icons, setIcons] = useState<"scene" | number | null>(null);
  const [types, setTypes] = useState(false);
  const i = p.scenes.findIndex((x) => x.id === s.id);
  const said = p.words.filter((w) => w.start >= s.start - 0.05 && w.start < s.end).map((w) => w.text).join(" ");
  const set = (patch: Partial<Scene>, tag?: string) => updateScene(s.id, patch, tag);
  const has = (...k: LayoutKind[]) => k.includes(s.layout);
  const picked = s.highlight.split(/\s+/).filter(Boolean);
  const bare = (w: string) => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");
  const iconed = has("feature-grid", "notifications", "choice", "flip-cards", "wheel", "gift-box", "carousel", "cube");
  /** One item can be marked: the right answer, or what a plain video ends on. */
  const lands = has("wheel", "gift-box");
  const backed = has("flip-cards", "carousel", "cube");
  const put = <T,>(list: T[], k: number, v: T, blank: T): T[] => Array.from({ length: Math.max(list.length, k + 1) }, (_, n) => (n === k ? v : (list[n] ?? blank)));
  const played = isPlayable(p);
  const quizzes = p.scenes.some((x) => x.layout === "quiz" && x.answer >= 0);
  const info = LAYOUT_INFO[s.layout];

  useWanted(box);

  const places = p.scenes.map((x, n) => ({ id: x.id, name: `${N(n + 1)}. ${x.headline || LAYOUT_INFO[x.layout][lang]}`.slice(0, 48) }));
  const jump = (value: string, onChange: (id: string) => void, label: string) => (
    <select aria-label={label} className="field" value={places.some((x) => x.id === value) || value === "end" ? value : ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">{L("Go on to the next scene", "পরের দৃশ্যে যাবে")}</option>
      {places.filter((x) => x.id !== s.id).map((x) => (
        <option key={x.id} value={x.id}>{L("Jump to ", "যাবে ")}{x.name}</option>
      ))}
      <option value="end">{L("End the video", "ভিডিও শেষ হবে")}</option>
    </select>
  );
  const small = "block text-[13.500px] leading-relaxed text-moss";

  return (
    <div ref={box} className="space-y-5">
      <h2 className="big text-[26px]">{L(`Scene ${i + 1} of ${p.scenes.length}`, `${N(p.scenes.length)}টির ${N(i + 1)} নম্বর দৃশ্য`)}</h2>

      {has("big-stat", "progress-ring", "social-post", "countdown", "price-card") ? (
        <div className={cx("grid gap-3", has("price-card") && "grid-cols-2")}>
          <Field label={has("social-post") ? L("Likes (empty shows none)", "লাইক (খালি রাখলে দেখাবে না)") : has("progress-ring") ? L("Percent", "শতাংশ") : has("countdown") ? L("Count down from", "যত থেকে গুনবে") : has("price-card") ? L("Price", "দাম") : L("Number", "সংখ্যা")}>
            <input data-field="stat" className="field text-lg font-[650]" maxLength={24} value={s.stat?.value ?? ""} onChange={(e) => set({ stat: { value: e.target.value, label: s.stat?.label ?? "" } }, "stat")} />
          </Field>
          {has("price-card") ? (
            <>
              <Field label={L("Old price, crossed out", "আগের দাম, কাটা থাকবে")}>
                <input data-field="attribution" className="field" maxLength={24} value={s.attribution} onChange={(e) => set({ attribution: e.target.value }, "attribution")} />
              </Field>
              <Field label={L("Words after the price", "দামের পাশের লেখা")} className="col-span-2">
                <input data-field="stat.label" lang={p.language} className="field" maxLength={60} value={s.stat?.label ?? ""} onChange={(e) => set({ stat: { value: s.stat?.value ?? "", label: e.target.value } }, "statlabel")} placeholder={L("per month", "প্রতি মাসে")} />
              </Field>
            </>
          ) : null}
        </div>
      ) : null}
      <Field label={has("quote") ? L("Quote", "উদ্ধৃতি") : has("social-post") ? L("Post", "পোস্ট") : has("quiz", "choice") ? L("Question", "প্রশ্ন") : L("Big words", "বড় লেখা")}>
        <textarea data-field="headline" rows={2} lang={p.language} className="field text-[17px]" maxLength={220} value={s.headline} onChange={(e) => set({ headline: e.target.value }, "headline")} />
      </Field>
      {s.headline.trim() ? (
        <div>
          <p className="mb-1.5 text-[14px] font-medium text-mist">{L("Click a word to give it colour", "রঙিন করতে শব্দে ক্লিক করুন")}</p>
          <div className="flex flex-wrap gap-1" lang={p.language}>
            {s.headline.split(/\s+/).filter(Boolean).map((w, k) => {
              const on = picked.includes(bare(w));
              return (
                <button key={k} type="button" aria-pressed={on} onClick={() => {
                  const next = on ? picked.filter((x) => x !== bare(w)) : [...picked, bare(w)];
                  // Kept in headline order, so neighbouring words join into one highlight.
                  set({ highlight: s.headline.split(/\s+/).map(bare).filter((x, n, a) => next.includes(x) && a.indexOf(x) === n).join(" ") });
                }} className={cx("cursor-pointer rounded-[3px_3px_8px_8px] px-2 py-0.5 text-[15px] transition-transform active:scale-95", on ? "bg-lime font-[620] text-ink" : "bg-card-2 text-mist hover:text-fog")}>
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {played && quizzes && !has("quiz") ? <p className={small}>{L("Write {score} or {total} in the words to show how many answers were right.", "কতটি উত্তর ঠিক হলো দেখাতে লেখার মধ্যে {score} বা {total} লিখুন।")}</p> : null}
      {played && !lands && p.scenes.some((x) => SURPRISES.includes(x.layout)) ? <p className={small}>{L("Write {prize} in the words to name what the wheel or the box gave.", "চাকা বা বাক্সে কী পাওয়া গেল জানাতে লেখার মধ্যে {prize} লিখুন।")}</p> : null}
      {has("hero-title", "search-bar", "question-hook", "progress-ring", "social-post", "countdown") ? (
        <Field label={has("search-bar") ? L("What is being searched", "যা খোঁজা হচ্ছে") : has("social-post") ? L("Line under the name", "নামের নিচের লেখা") : L("Small words", "ছোট লেখা")}>
          <input data-field="subtitle" lang={p.language} className="field" maxLength={320} value={s.subtitle} placeholder={L("You can leave this empty", "খালি রাখতে পারেন")} onChange={(e) => set({ subtitle: e.target.value }, "subtitle")} />
        </Field>
      ) : null}
      {has("quote", "social-post") ? (
        <Field label={has("quote") ? L("Who said it", "কে বলেছেন") : L("Name on the post", "পোস্টে যে নাম থাকবে")} hint={has("social-post") ? L("Use a real person's name only for words they really wrote.", "কারও আসল নাম দিলে শুধু তাঁর নিজের লেখা কথাই দিন।") : undefined}>
          <input data-field="attribution" lang={p.language} className="field" maxLength={100} value={s.attribution} onChange={(e) => set({ attribution: e.target.value }, "attribution")} />
        </Field>
      ) : null}
      {has("bullet-list", "steps", "search-bar", "feature-grid", "timeline", "notifications", "quiz", "choice", "flip-cards", "price-card", "wheel", "gift-box", "carousel", "cube") ? (
        <div>
          <Rows
            label={has("search-bar") ? L("Suggestions", "সাজেশন") : has("quiz") ? L("Answers. Tick the right one.", "উত্তরগুলো। সঠিকটিতে টিক দিন।") : has("choice") ? L("Choices, and where each one leads", "বাছাইগুলো, আর কোনটি কোথায় নেবে") : has("flip-cards") ? L("Cards. Front, then back.", "কার্ড। আগে সামনে, তারপর পেছনে।") : has("price-card") ? L("What they get", "যা যা পাবেন") : has("wheel") ? L("On the wheel", "চাকায় যা থাকবে") : has("gift-box") ? L("Inside the boxes", "বাক্সের ভেতরে যা থাকবে") : has("carousel") ? L("Cards. Title, then a few words.", "কার্ড। আগে শিরোনাম, তারপর কয়েকটি কথা।") : has("cube") ? L("Sides. Title, then a few words.", "কিউবের দিক। আগে শিরোনাম, তারপর কয়েকটি কথা।") : has("timeline") ? L("Moments", "ঘটনা") : has("notifications") ? L("Notifications", "নোটিফিকেশন") : L("Points", "পয়েন্ট")}
            max={has("search-bar") ? 3 : has("quiz", "choice", "flip-cards", "price-card", "gift-box", "cube") ? 4 : has("feature-grid", "wheel", "carousel") ? 6 : 5}
            count={s.items.length}
            onAdd={() => set({ items: [...s.items, ""] })}
            onRemove={(k) => {
              const rest = <T,>(x: T[]) => x.filter((_, n) => n !== k);
              set({ items: rest(s.items), itemIcons: rest(s.itemIcons), details: rest(s.details), goto: rest(s.goto), answer: s.answer === k ? -1 : s.answer > k ? s.answer - 1 : s.answer });
            }}
            row={(k) => (
              <span className="block space-y-1.5">
                <span className="flex gap-1.5">
                  {iconed ? (
                    <button type="button" onClick={() => setIcons(k)} title={L("Change icon", "আইকন বদলান")} aria-label={L(`Icon of point ${k + 1}`, `পয়েন্ট ${N(k + 1)} এর আইকন`)} className="grid w-10 shrink-0 cursor-pointer place-items-center rounded-[4px_4px_11px_11px] bg-card-2 text-mist hover:text-fog">
                      <IconByName name={itemIcon(s.itemIcons, s.items, k)} size={18} />
                    </button>
                  ) : null}
                  {has("quiz") || lands ? (
                    <button type="button" aria-pressed={s.answer === k} onClick={() => set({ answer: s.answer === k ? -1 : k })} title={lands ? L("A normal video shows this one", "সাধারণ ভিডিওতে এটি দেখাবে") : L("Mark as the right answer", "সঠিক উত্তর হিসেবে দিন")} aria-label={lands ? L(`A normal video shows number ${k + 1}`, `সাধারণ ভিডিওতে ${N(k + 1)} নম্বরটি দেখাবে`) : L(`Choice ${k + 1} is right`, `উত্তর ${N(k + 1)} সঠিক`)} className={cx("grid w-10 shrink-0 cursor-pointer place-items-center rounded-[4px_4px_11px_11px]", s.answer === k ? "bg-lime text-ink" : "bg-card-2 text-moss hover:text-fog")}>
                      <Check size={17} strokeWidth={3} aria-hidden />
                    </button>
                  ) : null}
                  <input data-field={`item.${k}`} lang={p.language} aria-label={L(`Point ${k + 1}`, `পয়েন্ট ${N(k + 1)}`)} className="field" maxLength={160} value={s.items[k]} onChange={(e) => set({ items: s.items.map((x, n) => (n === k ? e.target.value : x)) }, `item${k}`)} placeholder={has("timeline") ? L("1971: What happened", "১৯৭১: যা ঘটেছিল") : undefined} />
                </span>
                {backed ? <input data-field={`detail.${k}`} lang={p.language} aria-label={has("flip-cards") ? L(`Back of card ${k + 1}`, `কার্ড ${N(k + 1)} এর পেছন`) : L(`Words on card ${k + 1}`, `কার্ড ${N(k + 1)} এর কথা`)} className="field" maxLength={200} value={s.details[k] ?? ""} placeholder={has("flip-cards") ? L("What the back says", "পেছনে যা লেখা থাকবে") : L("A few words about it", "এটি নিয়ে কয়েকটি কথা")} onChange={(e) => set({ details: put(s.details, k, e.target.value, "") }, `detail${k}`)} /> : null}
                {has("choice") ? jump(s.goto[k] ?? "", (id) => set({ goto: put(s.goto, k, id, "") }), L(`Where choice ${k + 1} leads`, `বাছাই ${N(k + 1)} কোথায় নেবে`)) : null}
              </span>
            )}
          />
          {has("timeline") ? <p className={cx(small, "mt-1.5")}>{L("Write the date first, then a colon.", "আগে সাল বা তারিখ, তারপর কোলন (:) দিন।")}</p> : null}
          {lands ? <p className={cx(small, "mt-1.5")}>{has("wheel") ? L("The tick is where the wheel stops in a normal video. In an interactive video, luck decides.", "সাধারণ ভিডিওতে চাকা থামবে টিক দেওয়া জায়গায়। ইন্টার‍্যাক্টিভ ভিডিওতে ঠিক করবে ভাগ্য।") : L("The ticked box opens in a normal video. In an interactive video, the viewer picks one.", "সাধারণ ভিডিওতে টিক দেওয়া বাক্সটি খুলবে। ইন্টার‍্যাক্টিভ ভিডিওতে দর্শক নিজে বেছে নেবেন।")}</p> : null}
          {has("quiz") && s.answer < 0 ? <p className={cx(small, "mt-1.5")}>{L("With no tick, it stays a poll and no answer is shown.", "টিক না দিলে এটি ভোট হিসেবে থাকবে, উত্তর দেখাবে না।")}</p> : null}
        </div>
      ) : null}
      {has("cta", "price-card") ? (
        <Field label={L("Button text", "বোতামের লেখা")}>
          <input data-field="button" lang={p.language} className="field" maxLength={60} value={s.button} onChange={(e) => set({ button: e.target.value }, "button")} />
        </Field>
      ) : null}
      {LINKED.includes(s.layout) ? (
        <Field label={L("Link the button opens", "বোতাম যে লিংক খুলবে")} hint={s.url && !safeUrl(s.url) ? <span className="text-coral">{L("This is not a web, mail or phone link.", "এটি ওয়েব, মেইল বা ফোনের লিংক নয়।")}</span> : L("Works in the interactive page. An MP4 cannot open links.", "ইন্টার‍্যাক্টিভ পেজে কাজ করে। MP4 থেকে লিংক খোলা যায় না।")}>
          <input inputMode="url" className="field" maxLength={500} value={s.url} onChange={(e) => set({ url: e.target.value }, "url")} placeholder="https://" />
        </Field>
      ) : null}
      {has("myth-fact", "before-after") ? (
        <div className={cx("grid gap-3", has("before-after") && "grid-cols-2")}>
          {(["left", "right"] as const).map((side) => {
            const c = s.comparison ?? { leftTitle: "", leftItems: [], rightTitle: "", rightItems: [] };
            const label = has("before-after") ? (side === "left" ? L("Before", "আগে") : L("After", "পরে")) : side === "left" ? L("Wrong belief", "ভুল ধারণা") : L("The fact", "আসল কথা");
            return (
              <div key={side}>
                <Field label={label}>
                  <input data-field={side} lang={p.language} className="field" maxLength={80} value={c[`${side}Title`]} onChange={(e) => set({ comparison: { ...c, [`${side}Title`]: e.target.value } }, side)} />
                </Field>
                {has("before-after") ? <PictureSlot id={side === "left" ? s.imageId : s.image2Id} label={label} onPick={(id) => set(side === "left" ? { imageId: id } : { image2Id: id })} /> : null}
              </div>
            );
          })}
        </div>
      ) : null}
      {has("comparison") && s.comparison
        ? (["left", "right"] as const).map((side) => {
            const c = s.comparison!;
            const items = c[`${side}Items`];
            const change = (patch: Partial<typeof c>, tag?: string) => set({ comparison: { ...c, ...patch } }, tag);
            return (
              <div key={side} className="space-y-2">
                <Field label={side === "left" ? L("Left side", "বাঁ পাশ") : L("Right side", "ডান পাশ")}>
                  <input data-field={side} lang={p.language} className="field" maxLength={80} value={c[`${side}Title`]} onChange={(e) => change({ [`${side}Title`]: e.target.value }, side)} />
                </Field>
                <Rows label="" max={3} count={items.length} onAdd={() => change({ [`${side}Items`]: [...items, ""] })} onRemove={(k) => change({ [`${side}Items`]: items.filter((_, n) => n !== k) })} row={(k) => <input data-field={`${side}.${k}`} lang={p.language} aria-label={L(`Point ${k + 1}`, `পয়েন্ট ${N(k + 1)}`)} className="field" maxLength={140} value={items[k]} onChange={(e) => change({ [`${side}Items`]: items.map((x, n) => (n === k ? e.target.value : x)) }, `${side}${k}`)} />} />
              </div>
            );
          })
        : null}
      {has("chat-bubble") ? (
        <Rows
          label={L("Messages", "মেসেজ")}
          max={4}
          count={s.messages.length}
          onAdd={() => set({ messages: [...s.messages, { from: s.messages.at(-1)?.from === "them" ? "me" : "them", text: "" }] })}
          onRemove={(k) => set({ messages: s.messages.filter((_, n) => n !== k) })}
          row={(k) => {
            const m = s.messages[k];
            const change = (patch: Partial<typeof m>, tag?: string) => set({ messages: s.messages.map((x, n) => (n === k ? { ...x, ...patch } : x)) }, tag);
            return (
              <span className="flex gap-1.5">
                <button type="button" onClick={() => change({ from: m.from === "me" ? "them" : "me" })} title={L("Change who is speaking", "কে বলছে বদলান")} className={cx("w-14 shrink-0 cursor-pointer rounded-[4px_4px_11px_11px] text-[13.500px]", m.from === "me" ? "bg-lime text-ink" : "bg-card-2 text-mist")}>
                  {m.from === "me" ? L("Me", "আমি") : L("Them", "ওপাশ")}
                </button>
                <input data-field={`message.${k}`} lang={p.language} aria-label={L(`Message ${k + 1}`, `মেসেজ ${N(k + 1)}`)} className="field" maxLength={220} value={m.text} onChange={(e) => change({ text: e.target.value }, `msg${k}`)} />
              </span>
            );
          }}
        />
      ) : null}
      {has("bar-chart", "line-chart") ? (
        <>
          <Rows
            label={has("bar-chart") ? L("Bars", "বার") : L("Points on the line", "লাইনের বিন্দু")}
            max={has("bar-chart") ? 5 : 6}
            count={s.bars.length}
            onAdd={() => set({ bars: [...s.bars, { label: "", value: 50 }] })}
            onRemove={(k) => set({ bars: s.bars.filter((_, n) => n !== k) })}
            row={(k) => {
              const change = (patch: Partial<(typeof s.bars)[number]>) => set({ bars: s.bars.map((x, n) => (n === k ? { ...x, ...patch } : x)) }, `bar${k}`);
              return (
                <span className="flex gap-1.5">
                  <input data-field={`bar.${k}`} lang={p.language} aria-label={L(`Bar ${k + 1} label`, `বার ${N(k + 1)} এর নাম`)} className="field" maxLength={60} value={s.bars[k].label} onChange={(e) => change({ label: e.target.value })} />
                  <input type="number" aria-label={L(`Bar ${k + 1} value`, `বার ${N(k + 1)} এর মান`)} className="field w-24 shrink-0" value={s.bars[k].value} onChange={(e) => Number.isFinite(e.target.valueAsNumber) && change({ value: e.target.valueAsNumber })} />
                </span>
              );
            }}
          />
          <Field label={L("Unit", "একক")}>
            <input className="field" maxLength={12} value={s.unit} onChange={(e) => set({ unit: e.target.value }, "unit")} placeholder="%" />
          </Field>
        </>
      ) : null}
      <div className="flex items-center gap-4 border-t border-line pt-5">
        <button type="button" onClick={() => setTypes(true)} tabIndex={-1} aria-hidden className={cx("group shrink-0 cursor-pointer overflow-hidden rounded-[2px_2px_10px_10px]", p.aspect === "16:9" ? "w-[104px]" : "w-[62px]")}>
          <LiveCanvas project={sceneClip(p, i)} motion="hover" label="" className="block w-full" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium text-mist">{L("Shown as", "যেভাবে দেখানো হচ্ছে")}</p>
          <p className="text-[17px] font-[620]">{info[lang]}</p>
        </div>
        <Button onClick={() => setTypes(true)} aria-label={L(`Shown as ${info.en}. Show it another way.`, `${info.bn} হিসেবে দেখানো হচ্ছে। অন্যভাবে দেখান।`)}>{L("Change", "বদলান")}</Button>
      </div>
      {has("before-after") ? null : <PicturePanel project={p} scene={s} said={said} ready={ready} />}
      <Fold title={L("More for this scene", "এই দৃশ্যের আরও কিছু")} note={played ? L("Icon, seconds, where it leads", "আইকন, সেকেন্ড, কোথায় নিয়ে যাবে") : L("Icon, seconds, how it comes in", "আইকন, সেকেন্ড, যেভাবে আসে")}>
        <div className="space-y-5">
          {played && !has("choice") ? (
            <div>
              <p className="mb-1.5 text-[14px] font-medium text-mist">{L("After this scene, viewers go to", "এই দৃশ্যের পরে দর্শক যাবেন")}</p>
              {jump(s.next, (next) => set({ next }), L("After this scene, viewers go to", "এই দৃশ্যের পরে দর্শক যাবেন"))}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-[14px] font-medium text-mist">{L("Icon", "আইকন")}</p>
              <Button className="w-full justify-start!" onClick={() => setIcons("scene")}>
                <IconByName name={s.icon} size={18} /> <span className="truncate font-[430]">{s.icon}</span>
              </Button>
            </div>
            <Field label={L("How it comes in", "যেভাবে আসে")}>
              <select className="field h-10" disabled={i === 0} value={i === 0 ? "" : s.transition} onChange={(e) => set({ transition: e.target.value as Scene["transition"] })}>
                {i === 0 ? <option value="">{L("Opens the video", "ভিডিওর শুরু")}</option> : null}
                {TRANSITIONS.map((t) => (
                  <option key={t} value={t}>{TRANSITION_INFO[t][lang]}</option>
                ))}
              </select>
            </Field>
            <TimeField label={L("Starts at (seconds)", "শুরু (সেকেন্ড)")} value={s.start} disabled={i === 0} onCommit={(t) => update((x) => ({ scenes: moveCut(x.scenes, i, t) }))} />
            <TimeField label={L("Ends at (seconds)", "শেষ (সেকেন্ড)")} value={s.end} disabled={i === p.scenes.length - 1} onCommit={(t) => update((x) => ({ scenes: moveCut(x.scenes, i + 1, t) }))} />
          </div>
          {said ? (
            <div>
              <p className="mb-1.5 text-[14px] font-medium text-mist">{L("What is said here", "এখানে যা বলা হচ্ছে")}</p>
              <p lang={p.language} className="text-[15px] leading-relaxed text-mist">{said}</p>
            </div>
          ) : null}
          <div>
            <Button size="sm" icon={Sparkles} busy={redoing === s.id} disabled={!ready || !!redoing} onClick={() => void run.redesign(s).catch((e) => toast(explain(e)[lang], "error"))}>{L("Let AI design this scene again", "AI দিয়ে দৃশ্যটি আবার সাজান")}</Button>
            {ready ? null : <p className={cx(small, "mt-1.5")}>{L("Needs your free Cloudflare key.", "আপনার ফ্রি Cloudflare কী লাগবে।")}</p>}
          </div>
        </div>
      </Fold>
      <SceneTypes open={types} onClose={() => setTypes(false)} project={p} scene={s} said={said} onPick={(patch) => set(patch)} />
      <IconPicker key={String(icons)} open={icons !== null} value={typeof icons === "number" ? itemIcon(s.itemIcons, s.items, icons) : s.icon} onPick={(icon) => (typeof icons === "number" ? set({ itemIcons: put(s.itemIcons, icons, icon, "") }) : set({ icon }))} onClose={() => setIcons(null)} />
    </div>
  );
}

/** One of the two pictures of a before-and-after scene. */
function PictureSlot({ id, label, onPick }: { id: string | null; label: string; onPick: (id: string | null) => void }) {
  const { L, lang } = useLang();
  const file = useRef<HTMLInputElement>(null);
  const [blob, setBlob] = useState<{ id: string; blob: Blob } | null>(null);
  useEffect(() => {
    let live = true;
    if (id) void getImage(id).then((r) => live && r && setBlob({ id, blob: r.blob }));
    return () => {
      live = false;
    };
  }, [id]);
  const url = useBlobUrl(id && blob?.id === id ? blob.blob : null);
  return (
    <div className="mt-2">
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        try {
          onPick(await putImage(await prepareImage(f), f.name));
        } catch (err) {
          toast(explain(err)[lang], "error");
        }
      }} />
      <button type="button" onClick={() => file.current?.click()} aria-label={L(`Choose the picture: ${label}`, `ছবি বাছুন: ${label}`)} className="grid h-24 w-full cursor-pointer place-items-center overflow-hidden rounded-[4px_4px_12px_12px] bg-card-2 bg-cover bg-center text-mist hover:text-fog" style={url ? { backgroundImage: `url(${url})` } : undefined}>
        {url ? null : <ImagePlus size={22} aria-hidden />}
      </button>
      {id ? <Button size="sm" tone="ghost" icon={Trash2} className="mt-1" onClick={() => onPick(null)}>{L("Remove", "সরান")}</Button> : null}
    </div>
  );
}

function TimeField({ label, value, disabled, onCommit }: { label: string; value: number; disabled?: boolean; onCommit: (t: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const t = Number(draft);
    if (draft !== null && Number.isFinite(t)) onCommit(t);
    setDraft(null);
  };
  return (
    <Field label={label}>
      <input inputMode="decimal" className="field tabular-nums disabled:opacity-50" disabled={disabled} value={draft ?? value.toFixed(2)} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
    </Field>
  );
}

function Rows({ label, count, max, row, onAdd, onRemove }: { label: string; count: number; max: number; row: (i: number) => React.ReactNode; onAdd: () => void; onRemove: (i: number) => void }) {
  const { L } = useLang();
  return (
    <div>
      {label ? <p className="mb-1.5 text-[14px] font-medium text-mist">{label}</p> : null}
      <div className="space-y-1.5">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex items-center gap-1">
            <div className="min-w-0 flex-1">{row(i)}</div>
            <IconButton icon={X} label={L("Remove", "সরান")} onClick={() => onRemove(i)} />
          </div>
        ))}
      </div>
      {count < max ? (
        <Button size="sm" tone="ghost" icon={Plus} className="mt-1.5" onClick={onAdd}>
          {L("Add", "যোগ করুন")}
        </Button>
      ) : null}
    </div>
  );
}

function PicturePanel({ project: p, scene: s, said, ready }: { project: VideoProject; scene: Scene; said: string; ready: boolean }) {
  const { L, N, lang } = useLang();
  const { updateScene } = useStudio();
  const file = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const put = async (blob: Blob, name: string) => {
    const imageId = await putImage(await prepareImage(blob), name);
    updateScene(s.id, { imageId });
  };
  const guard = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
    } catch (e) {
      toast(explain(e)[lang], "error");
    } finally {
      setBusy(false);
    }
  };
  const suggested = p.language === "en" ? `${s.headline}. ${said}`.slice(0, 200) : "";
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[14px] font-medium text-mist">{L("Picture", "ছবি")}</h3>
        {s.imageId ? <IconButton icon={Trash2} label={L("Remove picture", "ছবি সরান")} onClick={() => updateScene(s.id, { imageId: null })} /> : null}
      </div>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void guard(() => put(f, f.name)); }} />
      {s.imageId && cardFits(s.layout, DIMENSIONS[p.aspect].w, DIMENSIONS[p.aspect].h) ? <Segmented full label={L("Picture placement", "ছবির অবস্থান")} value={s.imageMode} onChange={(imageMode) => updateScene(s.id, { imageMode })} options={[{ value: "background", label: L("Background", "পেছনে") }, { value: "card", label: L("Card", "কার্ড") }]} /> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" icon={ImagePlus} busy={busy && prompt === null} onClick={() => file.current?.click()}>
          {s.imageId ? L("Use another picture", "অন্য ছবি দিন") : L("Add a picture", "ছবি দিন")}
        </Button>
        {ready ? (
          <Button size="sm" icon={Sparkles} onClick={() => setPrompt(prompt === null ? suggested : null)}>
            {L("Make one with AI", "AI দিয়ে বানান")}
          </Button>
        ) : null}
      </div>
      {prompt !== null ? (
        <div className="mt-3 space-y-2">
          <textarea className="field h-20 text-sm" value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label={L("Describe the picture", "ছবির বর্ণনা")} placeholder={L("Describe the picture in English", "ছবিটির বর্ণনা ইংরেজিতে লিখুন")} />
          <Button size="sm" tone="primary" busy={busy} disabled={prompt.trim().length < 4} onClick={() => void guard(async () => { await put(await generateImage(`${prompt.trim()}. ${getTheme(p.themeId).blurb.en} No text, no letters.`), "AI picture"); setPrompt(null); })}>
            {L(`Make it, about ${Math.round(IMAGE_COST)} Neurons`, `বানান, প্রায় ${N(Math.round(IMAGE_COST))} নিউরন`)}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
