import { describe, expect, it } from "vitest";
import { countUp, graphemes, highlightRange } from "@/lib/renderer/text";
import { iconExists } from "@/lib/renderer/icons";
import { THEMES } from "@/lib/themes/registry";

describe("Bangla-safe text helpers", () => {
  it("never splits a conjunct", () => {
    expect(graphemes("স্ত্রী")).toEqual(["স্ত্রী"]);
    expect(graphemes("ক্ষমা")).toEqual(["ক্ষ", "মা"]);
    expect(graphemes("রাষ্ট্র")).toEqual(["রা", "ষ্ট্র"]);
    expect(graphemes("আন্তর্জাতিক").join("")).toBe("আন্তর্জাতিক");
  });
  it("finds highlights through punctuation and suffixes", () => {
    expect([...highlightRange(["Say", "less.", "Mean", "more."], "mean more")]).toEqual([2, 3]);
    expect([...highlightRange(["ঢাকার", "গল্প"], "ঢাকা")]).toEqual([0]);
    expect(highlightRange(["a", "b"], "zzz").size).toBe(0);
  });
  it("counts up in the same format it was given", () => {
    expect(countUp("87%", 0.5)).toBe("44%");
    expect(countUp("$1,250,000", 0.5)).toBe("$625,000");
    expect(countUp("১,০০,০০০+", 0.5)).toBe("৫০,০০০+");
    expect(countUp("4.5x", 0.5)).toBe("2.3x");
    // Never a wrong year on the way to the right one.
    expect(countUp("১৯৫২", 0.4)).toBe("১৯৫২");
    expect(countUp("1980s", 0.4)).toBe("1980s");
  });
});

describe("themes", () => {
  it("has 54 unique themes with real icons", () => {
    expect(THEMES).toHaveLength(54);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(54);
    expect(new Set(THEMES.map((t) => t.name.en)).size).toBe(54);
    expect(THEMES.map((t) => t.no)).toEqual(Array.from({ length: 54 }, (_, i) => i + 1));
    expect(THEMES.filter((t) => t.sample.icon && !iconExists(t.sample.icon)).map((t) => t.sample.icon)).toEqual([]);
  });
  it("uses icons that exist in the backgrounds and layouts", () => {
    const used = ["lightbulb", "star", "atom", "pencil", "book-open", "globe", "music", "ruler", "calculator", "rocket", "flask-conical", "brain", "smile", "music-2", "map-pin", "check", "circle-check", "circle-x", "arrow-down", "arrow-right", "user-round", "search", "trending-up"];
    expect(used.filter((n) => !iconExists(n))).toEqual([]);
  });
});
