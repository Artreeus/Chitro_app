"use client";
import { motion } from "framer-motion";
import { Clapperboard, Download, FileVideo, Gamepad2, Play, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { exportSize } from "@/lib/export/video";
import { bytes, clock, downloadBlob, safeName } from "@/lib/format";
import { useBlobUrl } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { ASPECT_INFO } from "@/lib/labels";
import { isPlayable } from "@/lib/play/state";
import { ASPECTS, type Aspect, type VideoProject } from "@/lib/schema";
import { exporter, fileName, useExporter, type ExportItem } from "@/lib/studio/exporter";
import { player } from "@/lib/studio/player";
import { push } from "@/lib/ui/sway";
import { SocialPanel } from "../publish/SocialPanel";
import { SubtitlePanel } from "../publish/SubtitlePanel";
import { ThumbPanel } from "../publish/ThumbPanel";
import { Button, Field, Fold, Meter, Segmented, Spinner, buttonClass, cx } from "../ui";
import { Foot, hung } from "./Foot";
import { Player } from "./Player";
import { Shapes } from "./Shapes";

/** Step 5: one button that makes the file, with settings that are right for most people. */
export function StepDownload({ project: p, onBack, onPlay }: { project: VideoProject; onBack: () => void; onPlay: () => void }) {
  const { L, N, lang } = useLang();
  const playable = isPlayable(p);
  const [kind, setKind] = useState<"video" | "page">(playable ? "page" : "video");
  const [quality, setQuality] = useState<720 | 1080>(1080);
  const [fps, setFps] = useState<30 | 60>(30);
  const [aspects, setAspects] = useState<Aspect[]>([p.aspect]);
  const [page, setPage] = useState<Blob | null>(null);
  const ex = useExporter();
  const mine = ex.projectId === p.id;
  const items = mine ? ex.items : [];
  const running = mine && ex.running;
  const last = kind === "video" ? [...items].reverse().find((x) => x.result) : undefined;
  const url = useBlobUrl(last?.result?.blob);
  const size = exportSize(p, quality);
  const flip = (a: Aspect) => setAspects((s) => (s.includes(a) ? (s.length > 1 ? s.filter((x) => x !== a) : s) : ASPECTS.filter((x) => x === a || s.includes(x))));
  const done = !running && (kind === "page" ? !!page : items.some((x) => x.result));
  const was = useRef(done);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done && !was.current) push(40);
    was.current = done;
  }, [done]);

  const make = async () => {
    player.pause();
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    if (kind === "page") setPage(await exporter.page(p));
    else await exporter.start(p, { quality, fps, aspects });
  };
  const names = aspects.map((a) => ASPECT_INFO[a].shape[lang]).join(", ");
  const title = "mb-3 text-[17px] font-[620]";

  return (
    <div className="flex flex-1 flex-col">
      <div ref={top} className="mx-auto w-full max-w-[1320px] scroll-mt-32 px-4 pt-7 pb-12 sm:px-6 lg:px-9">
        <motion.h1 key={String(done)} initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 240, damping: 17 }} className={cx("big text-[clamp(38px,5vw,70px)]", done && "text-lime")}>
          {done ? L("Done. Go and post it.", "তৈরি! এবার পোস্ট করুন।") : L("Save your video", "আপনার ভিডিও সেভ করুন")}
        </motion.h1>
        <div className="mt-6 grid grid-cols-1 items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1fr)_460px]">
          <div className="min-w-0 max-lg:order-2">
            {url && last?.result ? (
              <motion.video key={url} initial={{ y: -40, rotate: -3 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 11 }} style={{ transformOrigin: "50% 0" }} src={url} controls playsInline className={cx("mx-auto rounded-[3px_3px_16px_16px] bg-black", last.aspect === "16:9" ? "w-full" : "h-[min(60svh,600px)]")} />
            ) : (
              <Player project={p} />
            )}
          </div>
          <section className="min-w-0 space-y-7">
            {running && kind === "video" ? (
              <div className="space-y-5" aria-live="polite">
                {items.map((x) => <ExportRow key={x.aspect} item={x} name={p.name} />)}
                <p className="text-[15px] leading-relaxed text-mist">{L("Your computer is making the video now. Keep this tab open. You can use other pages of Chitro meanwhile.", "আপনার কম্পিউটার এখন ভিডিওটি বানাচ্ছে। এই ট্যাব খোলা রাখুন। এর মধ্যে চিত্রের অন্য পেজে কাজ করতে পারেন।")}</p>
              </div>
            ) : done ? (
              <div className="space-y-4">
                <p className="text-[17px] leading-relaxed">{L("The file is in the Downloads folder of this device. A copy is kept in My videos.", "ফাইলটি এই ডিভাইসের Downloads ফোল্ডারে আছে। একটি কপি আমার ভিডিওতেও রাখা আছে।")}</p>
                {kind === "page" && page ? (
                  <div className="flex items-center gap-3">
                    <span className="flex-1 text-[16px]">{L("Interactive page", "ইন্টার‍্যাক্টিভ পেজ")}<span className="block text-[13.500px] text-moss">{N(bytes(page.size))}</span></span>
                    <Button size="sm" icon={Download} onClick={() => downloadBlob(page, `${safeName(p.name)}.html`)}>{L("Save again", "আবার সেভ করুন")}</Button>
                  </div>
                ) : (
                  items.map((x) => <ExportRow key={x.aspect} item={x} name={p.name} />)
                )}
              </div>
            ) : null}
            {mine && ex.error ? <p role="alert" className="rounded-[4px_4px_14px_14px] bg-coral px-4 py-3 text-ink">{ex.error[lang]}</p> : null}

            {playable ? (
              <div>
                <h2 className={title}>{L("What do you need?", "কোনটি লাগবে?")}</h2>
                <div role="radiogroup" aria-label={L("What do you need?", "কোনটি লাগবে?")} className="grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      ["page", Gamepad2, L("A page people can play", "যে পেজে খেলা যায়"), L("Viewers can answer, choose and tap. One file that opens in any browser.", "দর্শক উত্তর দিতে, বাছতে, ছুঁতে পারবেন। একটি ফাইল, যেকোনো ব্রাউজারে খোলে।")],
                      ["video", FileVideo, L("A normal video", "সাধারণ ভিডিও"), L("For Reels, Shorts, TikTok and Facebook. It plays by itself.", "রিলস, শর্টস, টিকটক আর ফেসবুকের জন্য। নিজে থেকেই চলে।")],
                    ] as const
                  ).map(([k, Icon, name, note]) => (
                    <button key={k} type="button" role="radio" aria-checked={kind === k} disabled={running} onClick={() => setKind(k)} className={cx("cursor-pointer rounded-[4px_4px_18px_18px] px-5 py-4 text-left transition-colors", kind === k ? "on-lime bg-lime text-ink" : "bg-card text-mist hover:bg-card-2")}>
                      <Icon size={24} aria-hidden />
                      <span className={cx("mt-2.5 block text-[17px] font-[650]", kind !== k && "text-fog")}>{name}</span>
                      <span className="mt-1 block text-[14.500px] leading-snug">{note}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {kind === "page" ? (
              <div>
                <p className="max-w-[54ch] text-[15.500px] leading-relaxed text-mist">
                  {L("Everything is inside the file, so it also plays without the internet. To share it as a link, put it on a free host such as Cloudflare Pages or Netlify.", "সবকিছু ফাইলের ভেতরেই থাকে, তাই ইন্টারনেট ছাড়াও চলে। লিংক হিসেবে দিতে চাইলে Cloudflare Pages বা Netlify-এর মতো ফ্রি হোস্টে রাখুন।")}
                </p>
                <Button className="mt-4" icon={Play} onClick={onPlay}>{L("Try it yourself first", "আগে নিজে খেলে দেখুন")}</Button>
              </div>
            ) : (
              <>
                {running || done ? null : (
                  <p className="text-[16px] leading-relaxed text-mist">
                    {L("You get an MP4 file, ready for ", "আপনি পাবেন একটি MP4 ফাইল, যা দেওয়া যাবে ")}
                    {L(aspects.map((a) => ASPECT_INFO[a].en).join(", "), `${aspects.map((a) => ASPECT_INFO[a].bn).join(", ")}-এ`)}
                    {L(`. It lasts ${clock(p.duration)}, has no watermark and costs nothing.`, `। দৈর্ঘ্য ${N(clock(p.duration))}, ওয়াটারমার্ক নেই, কোনো খরচ নেই।`)}
                  </p>
                )}
                <Fold title={L("Size and quality", "আকার ও মান")} note={`${names}, ${N(`${quality}p`)}, ${N(fps)} fps`}>
                  <fieldset disabled={running} className="space-y-6 disabled:opacity-50">
                    <div>
                      <p className="mb-2 text-[14px] font-medium text-mist">{L("Shape. Tick more than one to post everywhere.", "আকার। সবখানে পোস্ট করতে একাধিক বাছুন।")}</p>
                      <Shapes many tight value={aspects} onPick={flip} />
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <Field label={L("Quality", "মান")}>
                        <Segmented full label={L("Quality", "মান")} value={quality} onChange={setQuality} options={[{ value: 1080, label: L("Best, 1080p", "সেরা, ১০৮০p") }, { value: 720, label: L("Smaller, 720p", "ছোট, ৭২০p") }]} />
                      </Field>
                      <Field label={L("Smoothness", "মসৃণতা")}>
                        <Segmented full label={L("Smoothness", "মসৃণতা")} value={fps} onChange={setFps} options={[{ value: 30, label: L("Normal, 30", "সাধারণ, ৩০") }, { value: 60, label: L("Smooth, 60", "মসৃণ, ৬০") }]} />
                      </Field>
                    </div>
                    {aspects.length === 1 && aspects[0] === p.aspect ? <p className="text-[14px] text-moss tabular-nums">{N(`${size.width} × ${size.height}`)}, {N(Math.round(p.duration * fps).toLocaleString("en-US"))} {L("frames", "ফ্রেম")}</p> : null}
                  </fieldset>
                </Fold>
              </>
            )}
            {done ? <Button icon={RotateCcw} onClick={() => void make()}>{L("Make the file again", "ফাইলটি আবার বানান")}</Button> : null}
          </section>
        </div>
        <section className="mt-14">
          <h2 className="big mb-5 text-[clamp(28px,3vw,42px)]">{L("Also for your post", "পোস্টের জন্য আরও")}</h2>
          <Fold title={L("Words and hashtags", "পোস্টের লেখা ও হ্যাশট্যাগ")} note={L("Ready to copy, for each app", "প্রতিটি অ্যাপের জন্য তৈরি, শুধু কপি করুন")}><SocialPanel bare project={p} /></Fold>
          <Fold title={L("Cover picture", "কভার ছবি")} note={L("A PNG from your best scene", "সেরা দৃশ্য থেকে একটি PNG")}><ThumbPanel bare project={p} /></Fold>
          <Fold title={L("Subtitle file", "সাবটাইটেল ফাইল")} note={L("For YouTube and Facebook", "YouTube ও Facebook-এর জন্য")}><SubtitlePanel bare project={p} /></Fold>
        </section>
      </div>
      <Foot onBack={onBack}>
        {running ? (
          kind === "video" ? <Button size="lg" className={hung} icon={X} onClick={() => exporter.cancel()}>{L("Cancel", "বাতিল")}</Button> : <Button tone="primary" size="lg" className={hung} busy>{L("Making the page", "পেজ তৈরি হচ্ছে")}</Button>
        ) : done ? (
          <Link href="/videos" className={cx(buttonClass("primary", "lg"), hung)}><Clapperboard size={19} aria-hidden /> {L("Go to My videos", "আমার ভিডিওতে যান")}</Link>
        ) : (
          <Button tone="primary" size="lg" className={hung} icon={Download} disabled={ex.running || !p.scenes.length} onClick={() => void make()}>
            {kind === "page" ? L("Make the page", "পেজ তৈরি করুন") : aspects.length > 1 ? L(`Make ${aspects.length} videos`, `${N(aspects.length)}টি ভিডিও তৈরি করুন`) : L("Make the video file", "ভিডিও ফাইল তৈরি করুন")}
          </Button>
        )}
      </Foot>
    </div>
  );
}

function ExportRow({ item: x, name }: { item: ExportItem; name: string }) {
  const { L, N, lang } = useLang();
  const r = x.result;
  if (r)
    return (
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-[16px]">{ASPECT_INFO[x.aspect][lang]}, {N(`${r.width} × ${r.height}`)}</span>
          <span className="block text-[13.500px] text-moss">
            {N(bytes(r.blob.size))}, {L(`made in ${x.seconds.toFixed(0)} s`, `${N(x.seconds.toFixed(0))} সেকেন্ডে তৈরি`)}, {r.ext.toUpperCase()}
          </span>
        </span>
        <Button size="sm" icon={Download} onClick={() => downloadBlob(r.blob, fileName(name, r))}>{L("Save again", "আবার সেভ করুন")}</Button>
      </div>
    );
  const g = x.progress;
  const pct = g ? g.frame / g.frames : 0;
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-[15px]">
        {x.state === "working" ? <Spinner /> : null}
        <span>{ASPECT_INFO[x.aspect][lang]}</span>
        <span className="ml-auto text-[13.500px] text-mist tabular-nums">
          {x.state === "waiting" ? L("Waiting", "অপেক্ষায়") : g?.stage === "render" ? `${N(Math.round(pct * 100))}%${g.eta !== null ? L(`, ${clock(g.eta)} left`, `, বাকি ${N(clock(g.eta))}`) : ""}` : g?.stage === "finish" ? L("Finishing the file", "ফাইল শেষ করা হচ্ছে") : L("Mixing sound", "শব্দ মেশানো হচ্ছে")}
        </span>
      </div>
      <Meter value={pct} label={L("Export progress", "এক্সপোর্টের অগ্রগতি")} />
    </div>
  );
}
