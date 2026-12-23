"use client";
import { ImageDown } from "lucide-react";
import { useMemo, useState } from "react";
import { bestCover, coverProject, renderStill } from "@/lib/export/still";
import { downloadBlob, safeName } from "@/lib/format";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { ASPECTS, DIMENSIONS, type Aspect, type VideoProject } from "@/lib/schema";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, Field, Segmented, toast } from "../ui";

/** `bare` leaves out the panel and its title, for places that already have both. */
export function ThumbPanel({ project, bare }: { project: VideoProject; bare?: boolean }) {
  const { L, N } = useLang();
  const best = bestCover(project);
  const [aspect, setAspect] = useState<Aspect>("16:9");
  const [sceneId, setSceneId] = useState(best?.id ?? "");
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const images = useProjectImages(project);
  const scene = project.scenes.find((s) => s.id === sceneId) ?? best;
  const cover = useMemo(() => (scene ? coverProject(project, scene, aspect, text ?? undefined) : null), [project, scene, aspect, text]);
  if (!scene || !cover) return null;
  const save = async () => {
    setBusy(true);
    try {
      const { w, h } = DIMENSIONS[aspect];
      downloadBlob(await renderStill(cover.project, cover.time), `${safeName(project.name, "thumbnail")}-${w}x${h}.png`);
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={bare ? "max-w-[720px]" : "panel px-6 pt-8 pb-6"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {bare ? null : <h2 className="big text-[30px]">{L("Thumbnail", "থাম্বনেইল")}</h2>}
        <Segmented label={L("Thumbnail shape", "থাম্বনেইলের আকার")} value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ value: a, label: a }))} />
      </div>
      <div className="mt-4 grid place-items-center overflow-hidden rounded-[4px_4px_16px_16px] bg-ink-deep p-3">
        <LiveCanvas project={cover.project} motion="still" poster={cover.time} images={images} label={L("Thumbnail preview", "থাম্বনেইল প্রিভিউ")} className={aspect === "16:9" ? "w-full rounded-[2px_2px_12px_12px]" : aspect === "1:1" ? "w-full max-w-80 rounded-[2px_2px_12px_12px]" : "h-[380px] rounded-[2px_2px_12px_12px]"} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={L("Scene", "দৃশ্য")}>
          <select className="field" value={scene.id} onChange={(e) => { setSceneId(e.target.value); setText(null); }}>
            {project.scenes.map((s, i) => (
              <option key={s.id} value={s.id}>
                {N(i + 1)}. {s.headline.slice(0, 60)}
                {s.id === best?.id ? L(" (best hook)", " (সেরা হুক)") : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label={L("Words on the picture", "ছবির লেখা")}>
          <input className="field" maxLength={120} value={text ?? scene.headline} onChange={(e) => setText(e.target.value)} />
        </Field>
      </div>
      <Button tone="primary" icon={ImageDown} busy={busy} onClick={save} className="mt-4">
        {L("Download PNG", "PNG ডাউনলোড")}
      </Button>
    </section>
  );
}
