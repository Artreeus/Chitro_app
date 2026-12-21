import type { z } from "zod";
import { SceneSchema, type Scene, type Word } from "./schema";

/** A scene written by hand. `at` is the first word or two the voice says when it begins. */
export type Draft = Partial<Omit<z.input<typeof SceneSchema>, "id" | "start" | "end">> & { at: string; layout: Scene["layout"] };

/** Builds scenes that begin exactly when their opening words are spoken. */
export function build(words: Word[], duration: number, drafts: Draft[], prefix: string): Scene[] {
  let from = 0;
  const starts = drafts.map((d, i) => {
    if (i === 0) return 0;
    const want = d.at.normalize("NFC").split(" ");
    const k = words.findIndex((_, n) => n >= from && want.every((w, j) => words[n + j]?.text.startsWith(w)));
    if (k < 0) throw new Error(`Script text not found: ${d.at}`);
    from = k + 1;
    return Math.max(0, Math.round((words[k].start - 0.1) * 1000) / 1000);
  });
  // "#3" stands for the third scene, because ids are only known now.
  const ref = (s: string) => s.replace(/^#(\d+)$/, `${prefix}_$1`);
  return drafts.map(({ at: _at, ...d }, i) => SceneSchema.parse({ ...d, goto: d.goto?.map(ref), next: d.next && ref(d.next), id: `${prefix}_${i + 1}`, start: starts[i], end: starts[i + 1] ?? duration }));
}
