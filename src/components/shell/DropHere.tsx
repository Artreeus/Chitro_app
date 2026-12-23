"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { importBackup } from "@/lib/storage/db";
import { starter } from "@/lib/studio/starter";
import { toast } from "../ui";

/** Drop a recording, a script or a backup anywhere on the page, and work starts from it. */
export function DropHere() {
  const { L, N } = useLang();
  const router = useRouter();
  const [over, setOver] = useState(false);
  useEffect(() => {
    let depth = 0;
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => {
      if (files(e) && depth++ === 0) setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (files(e) && --depth <= 0) {
        depth = 0;
        setOver(false);
      }
    };
    const allow = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = async (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      const f = e.dataTransfer?.files[0];
      if (!f) return;
      if (/^audio\//.test(f.type) || /\.(mp3|wav|m4a|ogg|webm|flac|aac)$/i.test(f.name)) {
        await starter.give({ audio: f });
        router.push("/studio?new=1");
      } else if (/^text\/plain|markdown/.test(f.type) || /\.(txt|md)$/i.test(f.name)) {
        starter.give({ text: (await f.text()).slice(0, 40_000) });
        router.push("/studio?new=1");
      } else if (/json$/i.test(f.name)) {
        try {
          const r = await importBackup(f);
          toast(L(`${r.added} videos restored.`, `${N(r.added)}টি ভিডিও ফিরেছে।`));
          router.push("/videos");
        } catch (err) {
          toast(err instanceof Error ? err.message : String(err), "error");
        }
      } else toast(L("Drop a recording, a text file or a Chitro backup.", "রেকর্ডিং, লেখার ফাইল বা চিত্রের ব্যাকআপ ছাড়ুন।"), "error");
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", allow);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", allow);
      window.removeEventListener("drop", drop);
    };
  }, [L, N, router]);
  if (!over) return null;
  return (
    <div className="on-lime pointer-events-none fixed inset-0 z-[75] grid place-items-center bg-lime text-ink">
      <p className="big max-w-[14ch] text-center text-[clamp(48px,9vw,130px)]">{L("Let go, and it becomes a video", "ছেড়ে দিন, ভিডিও হয়ে যাবে")}</p>
    </div>
  );
}
