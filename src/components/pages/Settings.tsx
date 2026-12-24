"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { CircleCheck, Eye, EyeOff, ImagePlus, ShieldCheck, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { verifyEnv, verifyToken, type VerifyResult } from "@/lib/cloudflare/client";
import { explain } from "@/lib/cloudflare/errors";
import { LLM_MODELS, WHISPER, llmNeurons, type WhisperKey } from "@/lib/cloudflare/models";
import { readKeys } from "@/lib/cloudflare/paste";
import { settings, useKeyStatus, useSettings, useUsage } from "@/lib/cloudflare/store";
import { sentenceClip } from "@/lib/demos";
import { useBlobUrl, useIsClient, useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { prepareImage } from "@/lib/images";
import { CAPTION_INFO } from "@/lib/labels";
import { CAPTION_STYLES, blankProject, type VideoProject } from "@/lib/schema";
import { getImage, putImage } from "@/lib/storage/db";
import { at } from "@/lib/site";
import { getTheme } from "@/lib/themes/registry";
import { setCalm, useAsked, useCalm } from "@/lib/ui/calm";
import { LiveCanvas } from "../player/LiveCanvas";
import { Page } from "../shell/Shell";
import { Button, Field, Segmented, Toggle, cx, toast } from "../ui";
import { CaptionSample } from "../studio/Inspector";
import { KeySteps } from "../site/KeySteps";
import { NeuronCard } from "./NeuronCard";

export function SettingsPage() {
  const { L } = useLang();
  const client = useIsClient();
  return (
    <Page title={L("Settings", "সেটিংস")} intro={L("Your brand, your key and your models. All of it is kept in this browser.", "আপনার ব্র্যান্ড, কী ও মডেল। সবকিছু এই ব্রাউজারেই থাকে।")}>
      {client ? (
        <div className="grid grid-cols-1 items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-12">
            <Brand />
            <KeyWizard />
            <Models />
          </div>
          <div className="space-y-10 lg:sticky lg:top-24">
            <NeuronCard />
            <FreeLock />
            <Movement />
            <History />
          </div>
        </div>
      ) : null}
    </Page>
  );
}

function KeyWizard() {
  const { L, lang } = useLang();
  const s = useSettings();
  const status = useKeyStatus();
  const [token, setToken] = useState(s.token);
  const [account, setAccount] = useState(s.accountId);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [choices, setChoices] = useState<VerifyResult["accounts"]>([]);

  const test = async (acc = account) => {
    setBusy(true);
    setError("");
    setOk("");
    try {
      const own = token.trim();
      const r = own ? await verifyToken(own, acc) : await verifyEnv();
      setChoices(r.accounts);
      if (r.needsAccountId) {
        setError(L("The token is valid, but it cannot list your account. Copy the Account ID from your Cloudflare dashboard, paste it below, and test again.", "টোকেন ঠিক আছে, কিন্তু অ্যাকাউন্টের তালিকা দেখতে পারছে না। Cloudflare ড্যাশবোর্ড থেকে Account ID কপি করে নিচে দিন, তারপর আবার পরীক্ষা করুন।"));
        return;
      }
      if (own) {
        settings.set({ token: own, accountId: r.accountId ?? "", accountName: r.accountName ?? "", lastTested: Date.now() });
        setAccount(r.accountId ?? "");
      }
      setOk(r.accountName ? L(`Connected to ${r.accountName}.`, `${r.accountName} এর সঙ্গে সংযুক্ত।`) : L("Connected.", "সংযুক্ত হয়েছে।"));
    } catch (e) {
      setError(explain(e)[lang]);
    } finally {
      setBusy(false);
    }
  };

  /** Whatever is pasted, in either box, ends up in the right place. */
  const paste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const found = readKeys(e.clipboardData.getData("text"));
    if (!found.token && !found.accountId) return;
    e.preventDefault();
    setError("");
    setOk("");
    if (found.token) setToken(found.token);
    if (found.accountId) setAccount(found.accountId);
  };

  return (
    <section id="key" data-tour="key" className="panel scroll-mt-24 px-6 pt-8 pb-7 sm:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="big text-[36px]">{L("Cloudflare key", "Cloudflare কী")}</h2>
        {status.ready ? (
          <span className="flex items-center gap-1.5 text-[14px] text-mint">
            <CircleCheck size={15} aria-hidden />
            {status.source === "env" ? L(`Using .env.local, account ${status.hint}`, `.env.local থেকে, অ্যাকাউন্ট ${status.hint}`) : L(`Saved${s.accountName ? ` for ${s.accountName}` : ""}`, `সেভ করা আছে${s.accountName ? `: ${s.accountName}` : ""}`)}
          </span>
        ) : null}
      </div>
      {status.ready ? null : (
        <div className="mt-5">
          <p className="mb-6 max-w-[60ch] text-[15.500px] leading-relaxed text-mist">
            {L("Optional, free, and takes about five minutes.", "ঐচ্ছিক, ফ্রি, মিনিট পাঁচেক লাগে।")}{" "}
            <a href={at(lang, "/guide/cloudflare-key")} target="_blank" className="text-fog underline decoration-line-2 decoration-2 underline-offset-[5px] hover:decoration-lime">{L("The same steps with drawings", "ছবিসহ একই ধাপগুলো")}</a>
          </p>
          <KeySteps lang={lang} small />
        </div>
      )}
      <div className="mt-6 space-y-4">
        <Field label={L("API token", "API টোকেন")}>
          <span className="relative block">
            <input className="field pr-11 font-mono" type={show ? "text" : "password"} autoComplete="off" spellCheck={false} value={token} onPaste={paste} onChange={(e) => setToken(e.target.value)} placeholder={status.source === "env" ? L("Leave empty to use .env.local", ".env.local ব্যবহার করতে খালি রাখুন") : ""} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? L("Hide token", "টোকেন লুকান") : L("Show token", "টোকেন দেখান")} className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-moss hover:text-fog">
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </Field>
        <Field label={L("Account ID (found for you when possible)", "Account ID (সম্ভব হলে নিজে থেকেই বসবে)")}>
          <input className="field font-mono" autoComplete="off" spellCheck={false} value={account} onPaste={paste} onChange={(e) => setAccount(e.target.value)} />
        </Field>
        {choices.length > 1 ? (
          <Field label={L("Several accounts were found. Which one?", "একাধিক অ্যাকাউন্ট পাওয়া গেছে। কোনটি?")}>
            <select className="field" value={account} onChange={(e) => { setAccount(e.target.value); void test(e.target.value); }}>
              {choices.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>
      <div aria-live="polite">
        {error ? <p className="mt-4 rounded-[4px_4px_14px_14px] bg-coral px-4 py-3 leading-relaxed text-ink">{error}</p> : null}
        {ok ? <p className="mt-4 flex items-center gap-2 text-sm text-mint"><CircleCheck size={16} aria-hidden /> {ok}</p> : null}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button tone="primary" icon={ShieldCheck} busy={busy} disabled={!token.trim() && status.source !== "env"} onClick={() => void test()}>
          {L("Test and save", "পরীক্ষা করে সেভ করুন")}
        </Button>
        {s.token ? (
          <Button tone="danger" icon={Trash2} onClick={() => { settings.set({ token: "", accountId: "", accountName: "" }); setToken(""); setAccount(""); setOk(""); toast(L("Key removed from this browser.", "এই ব্রাউজার থেকে কী মুছে ফেলা হয়েছে।")); }}>
            {L("Remove key", "কী মুছুন")}
          </Button>
        ) : null}
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-moss">
        {L("Testing uses no Neurons. The key stays in this browser and is sent only to Cloudflare, through the server that runs Chitro. If that is your own computer, .env.local is even safer: then the key never enters the browser.", "পরীক্ষায় কোনো নিউরন খরচ হয় না। কী এই ব্রাউজারেই থাকে, আর শুধু Cloudflare-এ যায়, যে সার্ভারে চিত্র চলে তার মাধ্যমে। নিজের কম্পিউটারে চালালে .env.local ফাইলে রাখা আরও নিরাপদ। তাহলে কী ব্রাউজারে আসেই না।")}
      </p>
    </section>
  );
}

function Models() {
  const { L, N, lang } = useLang();
  const s = useSettings();
  return (
    <section className="panel px-6 pt-8 pb-7 sm:px-8">
      <h2 className="big text-[36px]">{L("Models", "মডেল")}</h2>
      <p className="mt-2 text-[15.5px] text-mist">{L("If your choice is busy or too costly for today, the next one takes over by itself.", "আপনার পছন্দেরটি ব্যস্ত থাকলে বা আজকের জন্য বেশি খরচের হলে পরেরটি নিজেই কাজ চালায়।")}</p>
      <h3 className="mt-5 mb-2 text-[14px] font-medium text-mist">{L("Scene design", "দৃশ্য তৈরি")}</h3>
      <div role="radiogroup" aria-label={L("Scene design model", "দৃশ্য তৈরির মডেল")} className="space-y-1.5">
        {LLM_MODELS.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={s.llm === m.id} onClick={() => settings.set({ llm: m.id })} className={cx("flex w-full cursor-pointer items-center gap-4 rounded-[4px_4px_14px_14px] px-4 py-3 text-left text-[15.500px] transition-colors", s.llm === m.id ? "bg-lime text-ink" : "bg-ink-deep text-mist hover:bg-card-2")}>
            <span className={cx("font-[650]", s.llm !== m.id && "text-fog")}>{m.label}</span>
            <span className="max-sm:hidden">{m.note[lang]}</span>
            <span className={cx("ml-auto text-[13.500px] tabular-nums", s.llm === m.id ? "text-ink/70" : "text-moss")}>{L(`about ${Math.round(llmNeurons(m.id, 1500, 1500))} a minute`, `মিনিটে প্রায় ${N(Math.round(llmNeurons(m.id, 1500, 1500)))}`)}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-5 mb-2 text-[14px] font-medium text-mist">{L("Speech to text", "কথা থেকে লেখা")}</h3>
      <Segmented<WhisperKey> label={L("Whisper model", "Whisper মডেল")} value={s.whisper} onChange={(whisper) => settings.set({ whisper })} options={[{ value: "turbo", label: WHISPER.turbo.label }, { value: "base", label: WHISPER.base.label }]} />
      <p className="mt-2 text-[14px] text-moss">{L("Turbo is told which language to expect, which helps with Bangla. It costs about 5 Neurons a minute more.", "Turbo-কে আগে থেকেই ভাষা জানানো যায়, তাই বাংলায় সুবিধা। মিনিটে প্রায় ৫ নিউরন বেশি লাগে।")}</p>
    </section>
  );
}

function Brand() {
  const { L, lang } = useLang();
  const s = useSettings();
  const file = useRef<HTMLInputElement>(null);
  const row = useLiveQuery(() => (s.logoId ? getImage(s.logoId) : undefined), [s.logoId]);
  const logo = useBlobUrl(s.logoId ? row?.blob : null);
  // The kit shows itself: the same drawing code, with your colour, handle and logo on it.
  const images = useProjectImages(useMemo(() => demoWith(s.logoId), [s.logoId]));
  const shown = useMemo(() => {
    const p = sentenceClip(lang === "bn" ? "আপনার ভিডিও, আপনার চেহারা" : "Your videos, your look", getTheme("neo-brutalist"), "16:9");
    return { ...p, options: { ...p.options, handle: s.handle, accent: s.accent || null, logoId: s.logoId } };
  }, [lang, s.handle, s.accent, s.logoId]);
  return (
    <section className="panel px-6 pt-8 pb-7 sm:px-8">
      <h2 className="big text-[36px]">{L("Your brand", "আপনার ব্র্যান্ড")}</h2>
      <p className="mt-2 text-[15.5px] text-mist">{L("New videos start with these.", "নতুন ভিডিও এগুলো দিয়ে শুরু হবে।")}</p>
      <LiveCanvas project={shown} images={images} label={L("Your brand on a video", "ভিডিওতে আপনার ব্র্যান্ড")} className="mt-5 block w-full max-w-xl rounded-[3px_3px_16px_16px]" />
      <div className="mt-6 grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field label={L("Handle or channel name", "হ্যান্ডল বা চ্যানেলের নাম")}>
          <input className="field" maxLength={60} value={s.handle} onChange={(e) => settings.set({ handle: e.target.value })} placeholder="@yourchannel" />
        </Field>
        <Field label={L("Accent colour", "মূল রং")}>
          <span className="flex gap-2">
            <input type="color" aria-label={L("Pick a colour", "রং বাছুন")} className="h-10 w-14 cursor-pointer rounded-[4px_4px_12px_12px] bg-ink-deep p-1" value={s.accent || "#e2f46c"} onChange={(e) => settings.set({ accent: e.target.value })} />
            <Button disabled={!s.accent} onClick={() => settings.set({ accent: "" })}>{L("Use each theme's own", "থিমের নিজস্ব রং")}</Button>
          </span>
        </Field>
        <div>
          <p className="mb-1.5 text-[14px] font-medium text-mist">{L("Logo", "লোগো")}</p>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              settings.set({ logoId: await putImage(await prepareImage(f), f.name) });
            } catch (err) {
              toast(explain(err)[lang], "error");
            }
          }} />
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise */}
            {logo ? <img src={logo} alt={L("Your logo", "আপনার লোগো")} className="h-12 w-12 rounded-[3px_3px_10px_10px] bg-card-2 object-contain p-1" /> : null}
            <Button icon={ImagePlus} onClick={() => file.current?.click()}>{s.logoId ? L("Replace", "বদলান") : L("Add your logo", "লোগো দিন")}</Button>
            {s.logoId ? <Button tone="ghost" icon={Trash2} onClick={() => settings.set({ logoId: null })}>{L("Remove", "সরান")}</Button> : null}
          </span>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[14px] font-medium text-mist">{L("Caption style", "ক্যাপশনের ধরন")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={L("Caption style", "ক্যাপশনের ধরন")}>
            {CAPTION_STYLES.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={s.captionStyle === c} onClick={() => settings.set({ captionStyle: c })} className={cx("cursor-pointer rounded-[4px_4px_14px_14px] bg-ink-deep p-3 text-center outline-[3px] transition-colors", s.captionStyle === c ? "outline-lime" : "outline-transparent hover:bg-card-2")}>
                <span className="flex h-10 items-center justify-center gap-1.5 font-semibold"><CaptionSample style={c} bn={lang === "bn"} /></span>
                <span className="text-[13.500px] text-mist">{CAPTION_INFO[c][lang]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
const demoWith = (logoId: string | null) => blankProject({ id: "brand", options: { logoId } as VideoProject["options"] });

function FreeLock() {
  const { L } = useLang();
  const s = useSettings();
  return (
    <section className="panel px-6 pt-7 pb-6">
      <h2 className="big mb-3 text-[26px]">{L("Free lock", "ফ্রি লক")}</h2>
      <Toggle checked={s.freeLock} onChange={(freeLock) => settings.set({ freeLock })} label={L("Never go past the free allowance", "ফ্রি সীমা কখনও পেরোবে না")} />
      <p className="mt-2 text-[14px] leading-relaxed text-moss">
        {s.freeLock
          ? L("Any request that could pass 10,000 Neurons is stopped before it is sent. On Cloudflare's free plan you cannot be charged either way.", "যে অনুরোধে ১০,০০০ নিউরন পেরোতে পারে, তা পাঠানোর আগেই থামে। Cloudflare-এর ফ্রি প্ল্যানে এমনিতেও টাকা কাটার উপায় নেই।")
          : L("Off. If your Cloudflare account is on the paid Workers plan, usage above 10,000 Neurons a day is billed.", "বন্ধ। আপনার Cloudflare অ্যাকাউন্ট পেইড Workers প্ল্যানে থাকলে দিনে ১০,০০০ নিউরনের বেশি ব্যবহারে টাকা কাটবে।")}
      </p>
    </section>
  );
}

function Movement() {
  const { L } = useLang();
  const calm = useCalm();
  const asked = useAsked();
  return (
    <section className="panel px-6 pt-7 pb-6">
      <h2 className="big mb-3 text-[26px]">{L("Movement", "নড়াচড়া")}</h2>
      {asked ? null : <Toggle checked={!calm} onChange={(on) => setCalm(!on)} label={L("Let things move by themselves", "সবকিছু নিজে থেকে নড়ুক")} />}
      <p className="mt-2 text-[14px] leading-relaxed text-moss">
        {asked
          ? L("Your device asks for less movement, so Chitro stands still. Your videos move as always.", "আপনার ডিভাইসে নড়াচড়া কমানো আছে, তাই চিত্র স্থির থাকে। আপনার ভিডিও আগের মতোই চলবে।")
          : L("This is about the app only. Your videos move as always.", "এটি শুধু অ্যাপের জন্য। আপনার ভিডিও আগের মতোই চলবে।")}
      </p>
    </section>
  );
}

function History() {
  const { L, N, lang } = useLang();
  const { history, used } = useUsage();
  if (!history.length) return null;
  const days = [...history.slice(-6), { day: "today", used }];
  const max = Math.max(1, ...days.map((d) => d.used));
  return (
    <section className="panel px-6 pt-7 pb-6">
      <h2 className="text-[16px] text-mist">{L("Last days", "গত কয়েক দিন")}</h2>
      <ul className="mt-4 flex h-24 items-end gap-2">
        {days.map((d) => (
          <li key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${N(Math.round(d.used))}`}>
            <span className={cx("w-full rounded-[2px_2px_6px_6px]", d.day === "today" ? "bg-lime" : "bg-line-2")} style={{ height: `${Math.max(3, (d.used / max) * 78)}%` }} />
            <span className="text-[12.5px] text-moss">{d.day === "today" ? L("Today", "আজ") : new Date(`${d.day}T12:00:00Z`).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric" })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
