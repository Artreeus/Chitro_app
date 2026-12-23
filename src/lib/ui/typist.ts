import { useEffect, useMemo, useState } from "react";

/** Types one line after another, letter by whole letter, for as long as it is on. */
export function useTypist(lines: string[], on: boolean): { typed: string; line: string } {
  const [at, setAt] = useState({ i: 0, n: 0 });
  const line = lines[at.i % lines.length];
  const parts = useMemo(() => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(line)].map((s) => s.segment), [line]);
  useEffect(() => {
    if (!on) return;
    const done = at.n >= parts.length;
    const t = setTimeout(() => setAt(done ? { i: at.i + 1, n: 0 } : { i: at.i, n: at.n + 1 }), done ? 5200 : at.n === 0 ? 420 : 46 + Math.random() * 46);
    return () => clearTimeout(t);
  }, [at, on, parts]);
  return { typed: parts.slice(0, at.n).join(""), line };
}
