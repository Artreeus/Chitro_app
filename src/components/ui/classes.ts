/** Class names shared by the app and by pages that are written out on the server. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export type Tone = "primary" | "soft" | "ghost" | "danger" | "ink";
const TONES: Record<Tone, string> = {
  primary: "bg-lime text-ink hover:bg-[#f0fb9b]",
  soft: "bg-card-2 text-fog hover:bg-line-2",
  ghost: "text-mist hover:bg-card-2 hover:text-fog",
  danger: "bg-coral text-ink hover:bg-[#ffab95]",
  ink: "bg-ink text-lime hover:bg-ink-deep",
};
export const buttonClass = (tone: Tone = "soft", size: "sm" | "md" | "lg" = "md") =>
  cx(
    // Flat where it hangs, round below. Hovering stretches the letters, pressing pushes the whole thing.
    "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap select-none font-[620] transition-[background-color,color,transform,font-stretch] duration-200 ease-(--ease-spring) active:translate-y-[2px] active:scale-[.97] disabled:pointer-events-none disabled:opacity-40",
    size === "sm" ? "h-8 rounded-[4px_4px_10px_10px] px-3 text-[13.5px]" : size === "lg" ? "h-13 rounded-[5px_5px_17px_17px] px-6 text-[17px]" : "h-10 rounded-[4px_4px_13px_13px] px-4 text-[15px]",
    TONES[tone],
  );
