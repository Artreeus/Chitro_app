import type { Word } from "../schema";
import { captionLines } from "../renderer/captions";

const stamp = (s: number, sep: string) => {
  const ms = Math.round(s * 1000);
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
};

export function toSrt(words: Word[]): string {
  return captionLines(words, 42, 9)
    .map((l, i) => `${i + 1}\n${stamp(l.start, ",")} --> ${stamp(l.end, ",")}\n${l.words.map((w) => w.text).join(" ")}\n`)
    .join("\n");
}

export function toVtt(words: Word[]): string {
  return `WEBVTT\n\n${captionLines(words, 42, 9)
    .map((l) => `${stamp(l.start, ".")} --> ${stamp(l.end, ".")}\n${l.words.map((w) => w.text).join(" ")}\n`)
    .join("\n")}`;
}
