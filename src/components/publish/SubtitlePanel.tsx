"use client";
import { Captions } from "lucide-react";
import { toSrt, toVtt } from "@/lib/audio/subtitles";
import { downloadBlob, safeName } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { VideoProject } from "@/lib/schema";
import { Button } from "../ui";

/** `bare` leaves out the panel and its title, for places that already have both. */
export function SubtitlePanel({ project, bare }: { project: VideoProject; bare?: boolean }) {
  const { L } = useLang();
  if (!project.words.length) return null;
  const save = (ext: "srt" | "vtt") => downloadBlob(new Blob([ext === "srt" ? toSrt(project.words) : toVtt(project.words)], { type: "text/plain;charset=utf-8" }), `${safeName(project.name)}.${ext}`);
  return (
    <section className={bare ? "" : "panel px-6 pt-8 pb-6"}>
      {bare ? null : <h2 className="big text-[30px]">{L("Subtitle file", "সাবটাইটেল ফাইল")}</h2>}
      <p className="mt-1.5 text-[15.5px] leading-relaxed text-mist">{L("Upload it with your video on YouTube or Facebook so people can search, translate and read along.", "ইউটিউব বা ফেসবুকে ভিডিওর সঙ্গে দিন। দর্শক পড়তে, খুঁজতে ও অনুবাদ করতে পারবেন।")}</p>
      <div className="mt-4 flex gap-2">
        <Button icon={Captions} onClick={() => save("srt")}>SRT</Button>
        <Button icon={Captions} onClick={() => save("vtt")}>VTT</Button>
      </div>
    </section>
  );
}
