"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { ArchiveRestore, Download, HardDriveDownload, HardDriveUpload, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { bytes, clock, downloadBlob, safeName } from "@/lib/format";
import { useBin, useNow, useProjects } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { BIN_DAYS, binProject, db, deleteProject, exportBackup, importBackup, type ProjectRow } from "@/lib/storage/db";
import { Page } from "../shell/Shell";
import { Button, IconButton, Modal, Tabs, buttonClass, toast } from "../ui";
import { Masonry } from "../ui/Masonry";
import { ProjectCard } from "./ProjectCard";
import { ratioOf } from "./Templates";

type View = "videos" | "exports" | "bin";
const idOf = (r: ProjectRow) => r.id;
const ratio = (r: ProjectRow) => ratioOf(r.data.aspect);
const span = (r: ProjectRow) => (r.data.aspect === "16:9" ? 2 : 1);

export function Videos() {
  const { L, N } = useLang();
  const rows = useProjects();
  const bin = useBin();
  const now = useNow();
  const renders = useLiveQuery(() => db().renders.orderBy("createdAt").reverse().toArray(), []);
  const [view, setView] = useState<View>("videos");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [erase, setErase] = useState<ProjectRow[] | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => rows?.filter((r) => `${r.name} ${r.data.script}`.toLowerCase().includes(q.trim().toLowerCase())), [rows, q]);
  const card = useCallback((r: ProjectRow) => <ProjectCard row={r} />, []);

  const backup = async () => {
    setBusy(true);
    try {
      downloadBlob(await exportBackup(), `chitro-backup-${new Date().toISOString().slice(0, 10)}.json`);
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await importBackup(f);
      toast(L(`${r.added} videos restored. ${r.skipped} were already up to date.`, `${N(r.added)}টি ভিডিও ফিরেছে। ${N(r.skipped)}টি আগে থেকেই ঠিক ছিল।`));
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), "error");
    }
    if (file.current) file.current.value = "";
  };
  const daysLeft = (r: ProjectRow) => Math.max(1, BIN_DAYS - Math.floor((now - (r.deletedAt ?? now)) / 86_400_000));

  return (
    <Page
      title={L("My videos", "আমার ভিডিও")}
      actions={
        <>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void restore(e.target.files?.[0])} />
          <Button icon={HardDriveUpload} onClick={() => file.current?.click()}>{L("Restore a backup", "ব্যাকআপ ফেরান")}</Button>
          <Button icon={HardDriveDownload} busy={busy} disabled={!rows?.length} onClick={backup}>{L("Back up everything", "সব ব্যাকআপ নিন")}</Button>
        </>
      }
    >
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <Tabs
          label={L("Show", "দেখান")}
          value={view}
          onChange={setView}
          options={[
            { value: "videos", label: L("Videos", "ভিডিও"), count: N(rows?.length ?? 0) },
            { value: "exports", label: L("Exports", "এক্সপোর্ট"), count: N(renders?.length ?? 0) },
            { value: "bin", label: L("Bin", "বিন"), count: N(bin?.length ?? 0) },
          ]}
        />
        {view === "videos" && rows?.length ? (
          <label className="relative block w-full max-w-sm">
            <Search size={18} className="absolute top-1/2 left-0 -translate-y-1/2 text-moss" aria-hidden />
            <input className="h-11 w-full border-b-2 border-line-2 bg-transparent pl-8 text-[17px] outline-none placeholder:text-moss focus:border-lime" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search titles and scripts", "শিরোনাম ও স্ক্রিপ্ট খুঁজুন")} aria-label={L("Search videos", "ভিডিও খুঁজুন")} />
          </label>
        ) : null}
      </div>

      {view === "videos" ? (
        rows && !rows.length ? (
          <div className="py-10">
            <p className="big max-w-[18ch] text-[clamp(34px,5vw,72px)] text-moss">{L("The line is empty. Hang your first video on it.", "দাগটা খালি। প্রথম ভিডিওটি ঝুলিয়ে দিন।")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/studio?new=1" className={buttonClass("primary", "lg")}>{L("New video", "নতুন ভিডিও")}</Link>
              <Link href="/templates" className={buttonClass("soft", "lg")}>{L("Start from a template", "টেমপ্লেট দিয়ে শুরু")}</Link>
              <Link href="/studio?demo=demo-en" className={buttonClass("ghost", "lg")}>{L("Open a demo", "ডেমো খুলুন")}</Link>
            </div>
          </div>
        ) : (
          <>
            <Masonry items={shown ?? []} keyOf={idOf} ratio={ratio} span={span} foot={64} min={205} gap={24}>
              {card}
            </Masonry>
            {shown && !shown.length ? <p className="py-6 text-[18px] text-mist">{L("Nothing matches that search.", "এই খোঁজে কিছু মেলেনি।")}</p> : null}
          </>
        )
      ) : null}

      {view === "exports" ? (
        renders?.length ? (
          <ul className="max-w-4xl">
            {renders.map((r) => (
              <li key={r.id} className="flex items-center gap-4 border-t border-line py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px]">{r.name || L("Untitled video", "নামহীন ভিডিও")}</span>
                  <span className="text-[14px] text-moss tabular-nums">
                    {r.ext === "html" ? L("Interactive page", "ইন্টার‍্যাক্টিভ পেজ") : `${N(r.width)}×${N(r.height)}, ${N(r.fps)} fps`}, {N(clock(r.duration))}, {N(bytes(r.size))}
                  </span>
                </span>
                <Button size="sm" icon={Download} onClick={() => downloadBlob(r.blob, `${safeName(r.name)}.${r.ext}`)}>{r.ext.toUpperCase()}</Button>
                <IconButton icon={Trash2} label={L("Remove this export", "এই এক্সপোর্ট মুছুন")} onClick={() => void db().renders.delete(r.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[18px] text-mist">{L("Finished MP4 files and interactive pages are kept here, so you can download them again.", "তৈরি MP4 আর ইন্টার‍্যাক্টিভ পেজ এখানে থাকে, আবার ডাউনলোড করা যায়।")}</p>
        )
      ) : null}

      {view === "bin" ? (
        bin?.length ? (
          <div className="max-w-4xl">
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-mist">{L(`Videos stay here for ${BIN_DAYS} days.`, `ভিডিও এখানে ${N(BIN_DAYS)} দিন থাকে।`)}</p>
              <Button size="sm" tone="ghost" icon={Trash2} onClick={() => setErase(bin)}>{L("Empty the bin", "বিন খালি করুন")}</Button>
            </div>
            <ul>
              {bin.map((r) => (
                <li key={r.id} className="flex items-center gap-4 border-t border-line py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px]">{r.name || L("Untitled video", "নামহীন ভিডিও")}</span>
                    <span className="text-[14px] text-moss">{L(`${daysLeft(r)} days left`, `আর ${N(daysLeft(r))} দিন`)}</span>
                  </span>
                  <Button size="sm" icon={ArchiveRestore} onClick={() => void binProject(r.id, false)}>{L("Put back", "ফিরিয়ে আনুন")}</Button>
                  <IconButton icon={Trash2} label={L("Erase for good", "চিরতরে মুছুন")} onClick={() => setErase([r])} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[18px] text-mist">{L("The bin is empty.", "বিন খালি।")}</p>
        )
      ) : null}

      <Modal open={!!erase} onClose={() => setErase(null)} title={L("Erase for good?", "চিরতরে মুছবেন?")}>
        <p className="text-[16px] leading-relaxed text-mist">
          {erase?.length === 1
            ? L(`“${erase[0].name || "Untitled video"}”, its recording, exports and earlier versions will be erased. This cannot be undone.`, `“${erase[0].name || "নামহীন ভিডিও"}”, এর রেকর্ডিং, এক্সপোর্ট ও আগের সংস্করণ মুছে যাবে। আর ফেরানো যাবে না।`)
            : L(`${erase?.length ?? 0} videos with their recordings, exports and earlier versions will be erased. This cannot be undone.`, `${N(erase?.length ?? 0)}টি ভিডিও, রেকর্ডিং, এক্সপোর্ট ও আগের সংস্করণসহ মুছে যাবে। আর ফেরানো যাবে না।`)}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={() => setErase(null)}>{L("Keep", "রেখে দিন")}</Button>
          <Button tone="danger" icon={Trash2} onClick={async () => { for (const r of erase ?? []) await deleteProject(r.id); setErase(null); }}>
            {L("Erase", "মুছুন")}
          </Button>
        </div>
      </Modal>
    </Page>
  );
}
