"use client";
import { ClipboardCopy, Sparkles } from "lucide-react";
import { useState } from "react";
import { offlinePost, writePost, type SocialPost } from "@/lib/ai/pipeline";
import { PLATFORMS, type Platform } from "@/lib/ai/prompt";
import { explain } from "@/lib/cloudflare/errors";
import { useKeyStatus } from "@/lib/cloudflare/store";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { Button, Field, Segmented, toast } from "../ui";

const NAMES: Record<Platform, { en: string; bn: string }> = {
  facebook: { en: "Facebook", bn: "ফেসবুক" },
  instagram: { en: "Instagram", bn: "ইনস্টাগ্রাম" },
  youtube: { en: "YouTube", bn: "ইউটিউব" },
  tiktok: { en: "TikTok", bn: "টিকটক" },
};

/** `bare` leaves out the panel and its title, for places that already have both. */
export function SocialPanel({ project, bare }: { project: VideoProject; bare?: boolean }) {
  const { L, lang } = useLang();
  const { ready } = useKeyStatus();
  const [platform, setPlatform] = useState<Platform>("facebook");
  const [posts, setPosts] = useState<Partial<Record<Platform, SocialPost>>>({});
  const [busy, setBusy] = useState(false);
  const post = posts[platform] ?? offlinePost(project, platform);
  const edit = (patch: Partial<SocialPost>) => setPosts((s) => ({ ...s, [platform]: { ...post, ...patch } }));
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast(L("Copied.", "কপি হয়েছে।"));
  };
  const write = async () => {
    const at = platform;
    setBusy(true);
    try {
      const r = await writePost(project, at);
      setPosts((s) => ({ ...s, [at]: r }));
    } catch (e) {
      toast(explain(e)[lang], "error");
    } finally {
      setBusy(false);
    }
  };
  const all = [platform === "youtube" ? post.title : "", post.caption, post.hashtags.join(" ")].filter(Boolean).join("\n\n");
  return (
    <section className={bare ? "max-w-[720px]" : "panel px-6 pt-8 pb-6"}>
      {bare ? null : <h2 className="big text-[30px]">{L("Caption and hashtags", "ক্যাপশন ও হ্যাশট্যাগ")}</h2>}
      <div className="mt-4 overflow-x-auto">
        <Segmented label={L("Platform", "প্ল্যাটফর্ম")} value={platform} onChange={setPlatform} options={PLATFORMS.map((p) => ({ value: p, label: NAMES[p][lang] }))} />
      </div>
      <div className="mt-4 space-y-4">
        {platform === "youtube" ? (
          <Field label={L("Title", "শিরোনাম")}>
            <input className="field" value={post.title} maxLength={100} onChange={(e) => edit({ title: e.target.value })} />
          </Field>
        ) : null}
        <Field label={L("Caption", "ক্যাপশন")}>
          <textarea className="field min-h-36 leading-relaxed" value={post.caption} onChange={(e) => edit({ caption: e.target.value })} />
        </Field>
        <Field label={L("Hashtags", "হ্যাশট্যাগ")}>
          <textarea className="field min-h-16" value={post.hashtags.join(" ")} onChange={(e) => edit({ hashtags: e.target.value.split(" ") })} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button tone="primary" icon={ClipboardCopy} onClick={() => void copy(all)}>
          {L("Copy all", "সব কপি করুন")}
        </Button>
        <Button icon={Sparkles} busy={busy} disabled={!ready} onClick={write} title={ready ? undefined : L("Needs your free Cloudflare key", "আপনার ফ্রি Cloudflare কী লাগবে")}>
          {post.source === "ai" ? L("Write another", "আরেকটি লিখুন") : L("Write with AI", "AI দিয়ে লিখুন")}
        </Button>
        <span className="text-[14px] text-moss">{post.source === "ai" ? L("Written by AI. Read it before you post.", "AI লিখেছে। পোস্টের আগে পড়ে নিন।") : ready ? L("Made from your script for free.", "আপনার স্ক্রিপ্ট থেকে ফ্রি তৈরি।") : L("Made from your script for free. Add a key for AI writing.", "আপনার স্ক্রিপ্ট থেকে ফ্রি তৈরি। AI দিয়ে লেখাতে কী যোগ করুন।")}</span>
      </div>
    </section>
  );
}
