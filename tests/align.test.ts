import { describe, expect, it } from "vitest";
import { alignBySilence, alignScript, phrasesOf, timeFromScript, tokenizeScript } from "@/lib/audio/align";
import type { Word } from "@/lib/schema";

const monotonic = (w: Word[], dur: number) => {
  w.forEach((x, i) => {
    expect(x.end).toBeGreaterThan(x.start);
    expect(x.end).toBeLessThanOrEqual(dur + 0.021);
    if (i) expect(x.start).toBeGreaterThanOrEqual(w[i - 1].start);
    if (i) expect(x.start).toBeGreaterThanOrEqual(w[i - 1].end - 0.011);
  });
};
const heardFrom = (s: string, step = 0.4): Word[] => s.split(" ").map((text, i) => ({ text, start: i * step, end: i * step + step * 0.9 }));

describe("script alignment", () => {
  it("keeps the user's exact Bangla spelling while using the heard timing", () => {
    const script = "বিশ্ববিদ্যালয়ের ছাত্ররা রাষ্ট্রভাষার জন্য লড়েছিলেন।";
    const heard = heardFrom("বিশ্ববিদ্যালয়ের ছাত্রা রাষ্ট্রভাসার জন্য লরেছিলেন");
    const r = alignScript(script, heard, 2.2, []);
    expect(r.method).toBe("whisper");
    expect(r.words.map((w) => w.text).join(" ")).toBe(script.normalize("NFC"));
    expect(r.matched).toBe(1);
    expect(r.words[2].start).toBeCloseTo(0.8, 2);
  });

  it("times words that Whisper missed between their neighbours", () => {
    const r = alignScript("we build very small tools for people", [
      { text: "we", start: 0, end: 0.2 }, { text: "build", start: 0.2, end: 0.5 }, { text: "tools", start: 1.5, end: 1.9 },
      { text: "for", start: 1.9, end: 2.0 }, { text: "people", start: 2.0, end: 2.6 },
    ], 3, []);
    expect(r.words).toHaveLength(7);
    expect(r.words[2].start).toBeGreaterThanOrEqual(0.5);
    expect(r.words[3].end).toBeLessThanOrEqual(1.5);
    monotonic(r.words, 3);
  });

  it("matches Bangla digits to Latin digits", () => {
    const r = alignScript("১৯৫২ সালে", [{ text: "1952", start: 1, end: 1.6 }, { text: "সালে", start: 1.6, end: 2 }], 3, []);
    expect(r.words[0]).toMatchObject({ text: "১৯৫২", start: 1 });
  });

  it("survives extra heard words, no room between anchors, and rubbish", () => {
    const tight = alignScript("one two three four five six", [{ text: "one", start: 0, end: 1 }, { text: "six", start: 1.01, end: 2 }], 2, []);
    expect(tight.words).toHaveLength(6);
    monotonic(tight.words, 2);
    const noise = alignScript("আমার সোনার বাংলা", heardFrom("thank you for watching"), 4, [{ start: 0.5, end: 3 }]);
    expect(noise.method).toBe("silence");
    monotonic(noise.words, 4);
  });

  it("snaps sentence breaks to real pauses without any AI", () => {
    const w = alignBySilence("This is the first sentence. This one comes after the pause.", 6, [{ start: 0.5, end: 2.2 }, { start: 3.1, end: 5.6 }]);
    const second = w[5];
    expect(second.text).toBe("This");
    expect(second.start).toBeCloseTo(3.1, 1);
    monotonic(w, 6);
  });

  it("stays within a fraction of a second of a real recording, without any AI", () => {
    // Speech spans and true word times measured from a 33-second spoken recording.
    const script = "Do you drink enough water every day? Most people do not. Your brain is about 75% water. When you are thirsty, you feel tired, slow, and moody. Here is a simple plan. First, drink one glass when you wake up. Second, keep a bottle on your desk. Third, drink before every meal. Small sips all day work better than one big bottle at night. Try it for seven days, and tell me how you feel.";
    const speech = [[0.09, 1.89], [2.75, 3.87], [4.77, 7.39], [8.25, 9.29], [9.65, 10.59], [10.73, 11.19], [11.27, 11.79], [12.69, 13.91], [14.91, 15.29], [15.77, 17.45], [18.47, 18.99], [19.45, 20.79], [21.83, 22.15], [22.55, 23.87], [24.77, 27.95], [28.87, 30.29], [30.67, 32.05]].map(([start, end]) => ({ start, end }));
    const truth = [0.1, 0.23, 0.38, 0.7, 0.99, 1.34, 1.65, 2.76, 3.08, 3.42, 3.57, 4.78, 4.96, 5.28, 5.42, 5.71, 6.99, 8.25, 8.45, 8.61, 8.74, 9.67, 9.83, 10.11, 10.75, 11.28, 11.45, 12.68, 12.91, 13.05, 13.1, 13.5, 14.81, 15.76, 16.07, 16.3, 16.67, 16.86, 16.99, 17.27, 18.47, 19.41, 19.66, 19.72, 20.07, 20.26, 20.4, 21.74, 22.55, 22.85, 23.22, 23.52, 24.77, 25.16, 25.51, 25.75, 25.95, 26.22, 26.51, 26.7, 26.93, 27.15, 27.49, 27.66, 28.87, 29.18, 29.32, 29.47, 29.87, 30.68, 30.86, 31.13, 31.3, 31.49, 31.65];
    const w = alignBySilence(script, 32.83, speech);
    const off = w.map((x, i) => Math.abs(x.start - truth[i]));
    expect(w).toHaveLength(truth.length);
    expect(Math.max(...off)).toBeLessThan(0.4);
    expect(off.reduce((a, b) => a + b, 0) / off.length).toBeLessThan(0.12);
  });

  it("handles a long script quickly", () => {
    const s = Array.from({ length: 1600 }, (_, i) => `word${i % 211}`).join(" ");
    const t = performance.now();
    const r = alignScript(s, heardFrom(s, 0.35), 560, []);
    expect(performance.now() - t).toBeLessThan(6000);
    expect(r.matched).toBe(1);
    monotonic(r.words, 560);
  });

  it("joins loose punctuation and paces a script with no audio", () => {
    expect(tokenizeScript("আমি যাব । তুমি?")).toEqual(["আমি", "যাব।", "তুমি?"]);
    const { words, duration } = timeFromScript("Hello there. This is a test.");
    monotonic(words, duration);
    expect(phrasesOf(words).map((p) => p.text)).toEqual(["Hello there.", "This is a test."]);
  });
});
