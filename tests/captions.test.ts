import { describe, expect, it } from "vitest";
import { demoProjects } from "@/lib/demos";
import { captionLines } from "@/lib/renderer/captions";
import { toSrt } from "@/lib/audio/subtitles";

describe("captions", () => {
  it.each(demoProjects().map((p) => [p.id, p] as const))("%s: covers every word once, in order, with no orphans", (_i, p) => {
    for (const [chars, max] of [[26, 6], [46, 9], [14, 3]] as const) {
      const lines = captionLines(p.words, chars, max);
      expect(lines.flatMap((l) => l.words)).toEqual(p.words);
      lines.forEach((l, i) => {
        expect(l.words.length).toBeLessThanOrEqual(max);
        if (i) expect(l.start).toBeGreaterThanOrEqual(lines[i - 1].end - 0.001);
      });
      if (max > 3) {
        const alone = lines.filter((l) => l.words.length === 1 && l.words[0].text.length < 8).map((l) => l.words[0].text);
        expect(alone).toEqual([]);
      }
    }
  });
  it("writes valid SRT", () => {
    const srt = toSrt(demoProjects()[1].words);
    expect(srt).toMatch(/^1\n00:00:00,\d{3} --> 00:00:0\d,\d{3}\n/);
    expect(srt).toContain("ফেব্রুয়ারি".normalize("NFC"));
  });
});
