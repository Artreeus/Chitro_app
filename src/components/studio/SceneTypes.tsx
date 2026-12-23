"use client";
import { Gamepad2 } from "lucide-react";
import { useMemo } from "react";
import { toBnDigits } from "@/lib/format";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { LAYOUT_INFO } from "@/lib/labels";
import { WAITING } from "@/lib/play/state";
import { LAYOUTS, type LayoutKind, type Scene, type VideoProject } from "@/lib/schema";
import { clipOf } from "@/lib/studio/bench";
import { LiveCanvas } from "../player/LiveCanvas";
import { Modal, cx } from "../ui";

/** Sensible starting content, so a new layout never appears empty. */
export function fill(s: Scene, layout: LayoutKind, said: string, bn: boolean): Partial<Scene> {
  const t = (en: string, b: string) => (bn ? b : en);
  const parts = said.split(/[,;।.!?]+/).map((x) => x.trim()).filter((x) => x.length > 1).slice(0, 4);
  const few = parts.map((x) => x.split(/\s+/).slice(0, 6).join(" "));
  const patch: Partial<Scene> = { layout };
  if (["bullet-list", "steps", "feature-grid", "timeline", "notifications"].includes(layout) && !s.items.length) patch.items = parts.length > 1 ? parts : [s.headline || t("First point", "প্রথম বিষয়"), s.subtitle || t("Second point", "দ্বিতীয় বিষয়")];
  if (layout === "quiz" && s.items.length < 2) patch.items = bn ? ["প্রথম উত্তর", "দ্বিতীয় উত্তর", "তৃতীয় উত্তর"] : ["First answer", "Second answer", "Third answer"];
  if (layout === "choice" && s.items.length < 2) patch.items = few.length > 1 ? few.slice(0, 2) : bn ? ["এই পথে", "ওই পথে"] : ["This way", "That way"];
  if (layout === "flip-cards") {
    if (!s.items.length) patch.items = few.length > 1 ? few.slice(0, 3) : bn ? ["প্রশ্ন এক", "প্রশ্ন দুই"] : ["Question one", "Question two"];
    if (!s.details.some(Boolean)) patch.details = (patch.items ?? s.items).map((_, i) => t(`Answer ${i + 1}`, `উত্তর ${toBnDigits(i + 1)}`));
  }
  if (layout === "wheel" && s.items.length < 2) patch.items = few.length > 2 ? few : bn ? ["১০% ছাড়", "ফ্রি ডেলিভারি", "ছোট্ট উপহার"] : ["10% off", "Free delivery", "A small gift"];
  if (layout === "gift-box" && !s.items.length) patch.items = few.length > 1 ? few.slice(0, 3) : bn ? ["একটি চমক", "আরেকটি চমক", "বড় চমক"] : ["A surprise", "Another surprise", "The big one"];
  if ((layout === "carousel" && s.items.length < 2) || (layout === "cube" && !s.items.length)) patch.items = few.length > 1 ? few : bn ? ["প্রথম কার্ড", "দ্বিতীয় কার্ড", "তৃতীয় কার্ড"] : ["First card", "Second card", "Third card"];
  if (layout === "countdown" && !/[\d০-৯]/.test(s.stat?.value ?? "")) patch.stat = { value: t("3", "৩"), label: "" };
  if (layout === "price-card") {
    if (!s.stat?.value) patch.stat = { value: said.match(/[৳$€£₹]\s?[\d০-৯][\d০-৯.,]*/)?.[0] ?? t("$9", "৳৪৯৯"), label: s.stat?.label || t("one time", "এককালীন") };
    if (!s.items.length) patch.items = few.length > 1 ? few.slice(0, 3) : bn ? ["যা যা পাবেন", "আরও একটি সুবিধা"] : ["What they get", "One more benefit"];
    if (!s.button) patch.button = t("Get it now", "এখনই নিন");
  }
  if (layout === "big-stat" && !s.stat?.value) patch.stat = { value: said.match(/[\d০-৯][\d০-৯.,]*%?/)?.[0] ?? t("1", "১"), label: "" };
  if (layout === "progress-ring" && !s.stat?.value) patch.stat = { value: said.match(/[\d০-৯][\d০-৯.,]*\s*%/)?.[0] ?? t("100%", "১০০%"), label: "" };
  if (layout === "myth-fact" && !s.comparison) patch.comparison = { leftTitle: s.headline || t("What people think", "মানুষ যা ভাবে"), leftItems: [], rightTitle: s.subtitle || t("What is really true", "আসলে যা সত্যি"), rightItems: [] };
  if (layout === "line-chart" && s.bars.length < 2) patch.bars = [1, 2, 3].map((n) => ({ label: t(`Step ${n}`, `ধাপ ${toBnDigits(n)}`), value: n * 25 }));
  if ((layout === "comparison" || layout === "before-after") && !s.comparison) patch.comparison = { leftTitle: t("Before", "আগে"), leftItems: [], rightTitle: t("After", "পরে"), rightItems: [] };
  if (layout === "chat-bubble" && !s.messages.length) patch.messages = [{ from: "them", text: parts[0] ?? s.headline }, { from: "me", text: parts[1] ?? t("Exactly!", "ঠিক তাই!") }];
  if (layout === "bar-chart" && !s.bars.length) patch.bars = [{ label: t("A", "ক"), value: 40 }, { label: t("B", "খ"), value: 70 }];
  if (layout === "cta" && !s.button) patch.button = t("Follow for more", "ফলো করুন");
  if (layout === "search-bar" && !s.subtitle) patch.subtitle = s.highlight || s.headline;
  return patch;
}

/** Every scene type, each showing this very scene, so you choose with your eyes and not from a list of names. */
export function SceneTypes({ open, onClose, project: p, scene: s, said, onPick }: { open: boolean; onClose: () => void; project: VideoProject; scene: Scene; said: string; onPick: (patch: Partial<Scene>) => void }) {
  const { L, lang } = useLang();
  const images = useProjectImages(p);
  const cards = useMemo(() => {
    if (!open) return [];
    const i = p.scenes.findIndex((x) => x.id === s.id);
    return LAYOUTS.map((k) => {
      const patch = fill(s, k, said, p.language === "bn");
      const long = { ...s, ...patch, end: Math.max(s.end, s.start + 4) };
      return { k, patch, clip: { ...clipOf(p, i, long), id: `type-${k}` } };
    });
  }, [open, p, s, said]);
  return (
    <Modal open={open} onClose={onClose} title={L("Say it another way", "অন্যভাবে বলুন")} wide>
      <ul className={cx("grid gap-x-4 gap-y-6", p.aspect === "16:9" ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
        {cards.map(({ k, patch, clip }) => {
          const on = s.layout === k;
          return (
            <li key={k}>
              <button type="button" aria-pressed={on} onClick={() => { onPick(patch); onClose(); }} className="group block w-full cursor-pointer text-left">
                <span className={cx("relative block overflow-hidden rounded-[3px_3px_13px_13px] outline-[3px] outline-offset-2 transition-transform duration-300 ease-(--ease-spring) group-hover:-translate-y-1", on ? "outline-lime" : "outline-transparent")}>
                  <LiveCanvas project={clip} motion="hover" images={images} label="" className="block w-full" />
                </span>
                <span className={cx("mt-2 flex items-center gap-1.5 text-[14.500px]", on ? "font-[650] text-lime" : "text-mist group-hover:text-fog")}>
                  {LAYOUT_INFO[k][lang]}
                  {WAITING.includes(k) ? <Gamepad2 size={14} className="text-lime" aria-label={L("interactive", "ইন্টার‍্যাক্টিভ")} /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
