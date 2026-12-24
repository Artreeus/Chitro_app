"use client";
import { CopyPlus, Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { clock } from "@/lib/format";
import { useBlobUrl } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { DIMENSIONS } from "@/lib/schema";
import { binProject, duplicateProject, type ProjectRow } from "@/lib/storage/db";
import { getTheme } from "@/lib/themes/registry";
import { LiveCanvas } from "../player/LiveCanvas";
import { IconButton, toast } from "../ui";
import { inkOn } from "../player/Theatre";

export function ProjectCard({ row }: { row: ProjectRow }) {
  const { L, N, lang } = useLang();
  const [over, setOver] = useState(false);
  const thumb = useBlobUrl(row.thumb);
  const p = row.data;
  const theme = getTheme(p.themeId);
  const name = p.name || L("Untitled video", "নামহীন ভিডিও");
  const { w, h } = DIMENSIONS[p.aspect];
  const base = theme.background.stops[0].color;
  const date = new Date(row.updatedAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" });
  const bin = async () => {
    await binProject(p.id, true);
    toast(L("Moved to the bin.", "বিনে রাখা হয়েছে।"), "ok", { label: L("Undo", "ফিরিয়ে আনুন"), run: () => void binProject(p.id, false) });
  };
  return (
    <article className="group" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}>
      <Link href={`/studio?id=${p.id}${p.scenes.length ? "&step=4" : ""}`} aria-label={L(`Open ${name}`, `${name} খুলুন`)} className="relative block overflow-hidden rounded-[3px_3px_16px_16px] transition-transform duration-300 ease-(--ease-spring) group-hover:-translate-y-1.5" style={{ aspectRatio: `${w} / ${h}`, background: base }}>
        {p.scenes.length ? (
          thumb && !over ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise
            <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <LiveCanvas project={p} motion="hover" active={over} label={name} className="absolute inset-0 h-full w-full" />
          )
        ) : (
          <span lang={p.language} className="big absolute inset-0 overflow-hidden p-4 text-[22px]" style={{ color: inkOn(base) }}>
            {p.script.trim().slice(0, 90) || L("Draft", "খসড়া")}
          </span>
        )}
      </Link>
      <div className="mt-2.5 flex items-start gap-1 max-sm:flex-wrap">
        <div className="min-w-0 flex-1 max-sm:basis-full">
          <h3 className="truncate text-[16.500px] font-[560]" title={name}>{name}</h3>
          <p className="text-[13.500px] text-moss tabular-nums">{date}, {N(clock(p.duration))}</p>
        </div>
        <span className="flex max-sm:-ml-2 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
          {p.scenes.length ? (
            <Link href={`/studio?id=${p.id}&step=5`} title={L("Export", "এক্সপোর্ট")} aria-label={L(`Export ${name}`, `${name} এক্সপোর্ট করুন`)} className="grid h-8 w-8 place-items-center rounded-[3px_3px_10px_10px] text-mist hover:bg-card-2 hover:text-fog">
              <Download size={16} aria-hidden />
            </Link>
          ) : null}
          <IconButton
            icon={CopyPlus}
            size={16}
            className="h-8! w-8!"
            label={L("Make a copy", "কপি করুন")}
            onClick={async () => {
              await duplicateProject(p.id, { name: L(`${name} (copy)`, `${name} (কপি)`) });
              toast(L("Copy made.", "কপি তৈরি হয়েছে।"));
            }}
          />
          <IconButton icon={Trash2} size={16} className="h-8! w-8!" label={L("Move to the bin", "বিনে রাখুন")} onClick={() => void bin()} />
        </span>
      </div>
    </article>
  );
}
