import type { Scene } from "../schema";

/** The storyboard as people see and edit it: only fields that hold something, in a readable order. */
export function scenesToJson(scenes: Scene[]): string {
  // Links between scenes are written as scene numbers, which people can read and change.
  const ref = (id: string) => (id === "end" ? id : scenes.findIndex((x) => x.id === id) + 1 || "");
  const clean = scenes.map((s) => {
    const { id: _id, imageId: _im, image2Id: _im2, imageMode: _mode, items, itemIcons, answer, details, goto, next, messages, bars, stat, comparison, ...rest } = s;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rest)) if (v !== "") out[k] = v;
    if (stat && ["big-stat", "progress-ring", "social-post", "countdown", "price-card"].includes(s.layout)) out.stat = stat;
    if (items.length) out.items = items;
    if (itemIcons.some(Boolean)) out.itemIcons = itemIcons;
    if (["quiz", "wheel", "gift-box"].includes(s.layout) && answer >= 0 && items[answer]) out.answer = items[answer];
    if (["flip-cards", "carousel", "cube"].includes(s.layout) && details.some(Boolean)) out.details = details;
    if (s.layout === "choice" && goto.some((x) => ref(x))) out.goto = goto.map(ref);
    if (next && ref(next)) out.next = ref(next);
    if (comparison && ["comparison", "myth-fact", "before-after"].includes(s.layout)) out.comparison = comparison;
    if (messages.length) out.messages = messages;
    if (bars.length) out.bars = bars;
    return out;
  });
  return JSON.stringify({ scenes: clean }, null, 2);
}
