"use client";
import { ClipboardCopy, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Fallen } from "@/components/shell/Fallen";
import { Button, buttonClass, toast } from "@/components/ui";
import { useLang } from "@/lib/i18n";

export default function Problem({ error, retry }: { error: unknown; retry: () => void }) {
  const { L } = useLang();
  const text = error instanceof Error ? error.message : String(error);
  // A new version was put in place while this tab was open, so its old files are gone.
  const old = /chunk|dynamically imported module|importing a module/i.test(text);
  useEffect(() => console.error(error), [error]);
  return (
    <Fallen
      sign="!"
      title={old ? L("There is a newer version", "নতুন সংস্করণ এসেছে") : L("Something came loose", "কিছু একটা খুলে গেছে")}
      actions={
        <>
          <Button tone="primary" size="lg" icon={RotateCcw} onClick={() => (old ? window.location.reload() : retry())}>{old ? L("Load it", "চালু করুন") : L("Try again", "আবার চেষ্টা করুন")}</Button>
          <Link href="/videos" className={buttonClass("soft", "lg")}>{L("My videos", "আমার ভিডিও")}</Link>
          {old ? null : <Button tone="ghost" size="lg" icon={ClipboardCopy} onClick={() => void navigator.clipboard.writeText(`${text}\n${error instanceof Error ? error.stack : ""}`).then(() => toast(L("Copied.", "কপি হয়েছে।")))}>{L("Copy details", "বিস্তারিত কপি করুন")}</Button>}
        </>
      }
    >
      <p>{L("Your videos are safe. Every change is saved in this browser as you make it.", "আপনার ভিডিওগুলো নিরাপদ। প্রতিটি পরিবর্তন সঙ্গে সঙ্গে এই ব্রাউজারে সেভ হয়।")}</p>
      {old ? null : <p className="font-mono text-[13.500px] break-words text-moss">{text}</p>}
    </Fallen>
  );
}
