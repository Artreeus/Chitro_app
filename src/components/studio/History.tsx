"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { Undo2 } from "lucide-react";
import { useNow } from "@/lib/hooks";
import { useLang, type Lang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { keepVersion, versionsOf, type VersionWhy } from "@/lib/storage/db";
import { sceneClip } from "@/lib/studio/bench";
import { player } from "@/lib/studio/player";
import { useStudio } from "@/lib/studio/store";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, Modal, toast } from "../ui";

const WHY: Record<VersionWhy, Record<Lang, string>> = {
  opened: { en: "When you opened it", bn: "খোলার সময়" },
  auto: { en: "Kept while you worked", bn: "কাজের মাঝে রাখা" },
  redesign: { en: "Before new scenes were made", bn: "নতুন দৃশ্য তৈরির আগে" },
  restore: { en: "Before you went back", bn: "আগেরটিতে ফেরার আগে" },
};

/** Every video remembers how it looked before, so any experiment can be taken back. */
export function History({ open, onClose, project, lang }: { open: boolean; onClose: () => void; project: VideoProject; lang: Lang }) {
  const { L, N } = useLang();
  const now = useNow();
  const list = useLiveQuery(() => (open ? versionsOf(project.id) : []), [open, project.id]);
  const ago = (t: number) => {
    const m = Math.max(0, Math.round((now - t) / 60_000));
    const f = new Intl.RelativeTimeFormat(lang === "bn" ? "bn-BD" : "en", { numeric: "auto" });
    return m < 60 ? f.format(-m, "minute") : m < 1440 ? f.format(-Math.round(m / 60), "hour") : f.format(-Math.round(m / 1440), "day");
  };
  const back = async (p: VideoProject) => {
    await keepVersion(project, "restore");
    player.pause();
    const { update, select } = useStudio.getState();
    update({ ...p, id: project.id, createdAt: project.createdAt, step: p.scenes.length ? 4 : 1 });
    select(p.scenes[0]?.id ?? null);
    onClose();
    toast(L("That version is back.", "ওই সংস্করণ ফিরে এসেছে।"), "ok", { label: L("Undo", "আনডু"), run: () => useStudio.getState().undo() });
  };
  return (
    <Modal open={open} onClose={onClose} title={L("Earlier versions", "আগের সংস্করণ")}>
      {list && !list.length ? <p className="text-mist">{L("Nothing yet. Chitro keeps a copy every few minutes while you work.", "এখনও কিছু নেই। কাজের সময় চিত্র কয়েক মিনিট পরপর একটি কপি রাখে।")}</p> : null}
      <ul>
        {list?.map((v) => (
          <li key={v.id} className="flex items-center gap-4 border-t border-line py-3 first:border-0 first:pt-0">
            <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[2px_2px_9px_9px] bg-ink-deep">
              {v.data.scenes.length ? <LiveCanvas project={sceneClip(v.data, 0)} motion="hover" label="" className={v.data.aspect === "9:16" ? "h-full" : "w-full"} /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px]">{ago(v.at)}</span>
              <span className="block text-[13.500px] text-moss">{WHY[v.why][lang]}, {L(`${v.data.scenes.length} scenes`, `${N(v.data.scenes.length)}টি দৃশ্য`)}</span>
            </span>
            <Button size="sm" icon={Undo2} onClick={() => void back(v.data)}>{L("Go back to this", "এটিতে ফিরুন")}</Button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
