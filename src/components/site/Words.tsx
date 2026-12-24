import { Fragment, type CSSProperties } from "react";

/** The place of something in a row, for entrances that follow one after another. */
export const nth = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * A headline word by word, so the words can come down one after another. Put `data-in="hang"` on the
 * headline. Words are never split: a Bangla word is one piece under one line.
 */
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((w, i) => (
    <Fragment key={i}>
      {i ? " " : ""}
      <span className="hang" style={nth(from + i)}>{w}</span>
    </Fragment>
  ));
}
