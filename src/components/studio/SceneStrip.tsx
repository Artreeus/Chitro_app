"use client";
import { ArrowLeft, ArrowRight, Gamepad2, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { LAYOUT_INFO } from "@/lib/labels";
import { isInteractive } from "@/lib/play/state";
import type { VideoProject } from "@/lib/schema";
import { bench, sceneClip } from "@/lib/studio/bench";
import { player, usePlayer } from "@/lib/studio/player";
import { addScene, removeScene, swapScenes, useStudio } from "@/lib/studio/store";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, cx, toast } from "../ui";

/**
 * All scenes in a row, one card each, however long they last. The line above them fills with light as
 * the video plays, so you always see where you are.
 */
export function SceneStrip({ project: p, onPick }: { project: VideoProject; onPick?: () => void }) {
  const { L, N, lang } = useLang();
  const { selected, select } = useStudio();
  const images = useProjectImages(p);
  const scroller = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLOListElement>(null);
  const light = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let was = -1;
    const place = (t: number, playing: boolean) => {
      const i = Math.max(0, p.scenes.findLastIndex((s) => t >= s.start));
      const s = p.scenes[i];
      const el = row.current?.children[i] as HTMLElement | undefined;
      if (!s || !el || !light.current) return;
      light.current.style.width = `${el.offsetLeft + el.offsetWidth * Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)))}px`;
      const box = scroller.current;
      if (playing && was !== i && box && (el.offsetLeft < box.scrollLeft || el.offsetLeft + el.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollTo({ left: el.offsetLeft - 24, behavior: "smooth" });
      was = i;
    };
    const now = usePlayer.getState();
    place(now.time, false);
    return usePlayer.subscribe((n) => place(n.time, n.playing));
  }, [p.scenes]);
  // The chosen card is brought into sight, also when it was chosen in the picture.
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[data-on="true"]');
    const box = scroller.current;
    if (el && box && (el.offsetLeft < box.scrollLeft || el.offsetLeft + el.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
  }, [selected]);

  return (
    <div ref={scroller} className="rail relative overflow-x-auto">
      <div className="relative w-max min-w-full border-t-[5px] border-line-2">
        <span ref={light} aria-hidden className="absolute -top-[5px] left-0 h-[5px] w-0 bg-lime" />
        <ol ref={row} className="flex gap-1.5">
          {p.scenes.map((s, i) => {
            const info = LAYOUT_INFO[s.layout];
            const on = s.id === selected;
            const name = s.headline || s.stat?.value || info[lang];
            return (
              <li key={s.id} data-on={on} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={L(`Scene ${i + 1}: ${name}`, `দৃশ্য ${N(i + 1)}: ${name}`)}
                  onClick={() => {
                    select(s.id);
                    player.pause();
                    player.show(s);
                    onPick?.();
                  }}
                  className={cx("flex h-[78px] cursor-pointer overflow-hidden rounded-[0_0_14px_14px] text-left transition-colors", on ? "on-lime bg-lime text-ink" : "bg-card text-fog hover:bg-card-2")}
                >
                  <LiveCanvas project={sceneClip(p, i)} motion="hover" images={images} label="" className="pointer-events-none h-full shrink-0 border-[3px] border-transparent bg-clip-content" />
                  <span className="w-[104px] px-2 pt-2.5">
                    <span className={cx("flex items-center gap-1.5 text-[13px] leading-none font-[650]", on ? "text-ink/70" : "text-moss")}>
                      {N(i + 1)}
                      {isInteractive(s) ? <Gamepad2 size={13} aria-hidden /> : null}
                    </span>
                    <span lang={p.language} className="mt-1 line-clamp-2 text-[14px] leading-[1.25] break-words">{name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** What can be done with the chosen scene. Each button says so in words. */
export function SceneActions({ project: p }: { project: VideoProject }) {
  const { L } = useLang();
  const { selected, select, update } = useStudio();
  const i = Math.max(0, p.scenes.findIndex((s) => s.id === selected));
  const s = p.scenes[i];
  const move = (to: number) => {
    update((x) => ({ scenes: swapScenes(x.scenes, i, to) }));
    select(p.scenes[to].id);
    player.show(p.scenes[to]);
  };
  const add = () => {
    const r = addScene(p.scenes, s.id, L("Your words here", "এখানে লিখুন"));
    if (!r) return toast(L("This scene is too short to share its time. Choose a longer one, then add.", "এই দৃশ্যটি খুব ছোট, সময় ভাগ করা যাচ্ছে না। বড় একটি দৃশ্য বেছে তারপর যোগ করুন।"));
    player.pause();
    update({ scenes: r.scenes });
    select(r.id);
    player.show(r.scenes[i + 1]);
    bench.edit("headline");
  };
  if (!s) return null;
  return (
    <>
      <Button size="sm" tone="ghost" icon={Plus} onClick={add}>{L("Add a scene", "দৃশ্য যোগ করুন")}</Button>
      <Button size="sm" tone="ghost" icon={ArrowLeft} disabled={i === 0} onClick={() => move(i - 1)} aria-label={L("Move this scene earlier", "দৃশ্যটি আগে নিন")}><span className="max-sm:hidden">{L("Move earlier", "আগে নিন")}</span></Button>
      <Button size="sm" tone="ghost" disabled={i === p.scenes.length - 1} onClick={() => move(i + 1)} aria-label={L("Move this scene later", "দৃশ্যটি পরে নিন")}><span className="max-sm:hidden">{L("Move later", "পরে নিন")}</span> <ArrowRight size={15} aria-hidden /></Button>
      <Button size="sm" tone="ghost" icon={Trash2} disabled={p.scenes.length < 2} onClick={() => dropScene(L)}>{L("Delete", "মুছুন")}</Button>
    </>
  );
}

/** Removes the chosen scene, from a button or from the keyboard. */
export function dropScene(L: (en: string, bn: string) => string): void {
  const { project: p, selected, update, select, undo } = useStudio.getState();
  if (!p || !selected || p.scenes.length < 2) return;
  const i = p.scenes.findIndex((s) => s.id === selected);
  const next = removeScene(p.scenes, selected);
  update({ scenes: next });
  const at = next[Math.max(0, i - 1)];
  select(at?.id ?? null);
  if (at) player.show(at);
  toast(L("Scene deleted. The one beside it fills the time.", "দৃশ্য মুছে গেছে। পাশের দৃশ্য সময়টা পূরণ করেছে।"), "ok", { label: L("Undo", "আনডু"), run: undo });
}
