import type { FontSpec } from "./types";

type F = Pick<FontSpec, "latin" | "latinWeight" | "bengali" | "bengaliWeight"> & Partial<FontSpec>;
const make = (f: F) => f;

/** Latin and Bangla faces chosen to share a mood, so mixed-language titles still look like one voice. */
export const FONTS = {
  interBlack: make({ latin: "Inter", latinWeight: 800, bengali: "Hind Siliguri", bengaliWeight: 700, tracking: -0.03, leading: 1.08 }),
  interHeavy: make({ latin: "Inter", latinWeight: 900, bengali: "Noto Sans Bengali", bengaliWeight: 900, tracking: -0.04, leading: 1.02 }),
  interSemi: make({ latin: "Inter", latinWeight: 600, bengali: "Hind Siliguri", bengaliWeight: 600, tracking: -0.02, leading: 1.15 }),
  inter: make({ latin: "Inter", latinWeight: 500, bengali: "Hind Siliguri", bengaliWeight: 500, leading: 1.32 }),
  grotesk: make({ latin: "Space Grotesk", latinWeight: 700, bengali: "Noto Sans Bengali", bengaliWeight: 800, tracking: -0.03, leading: 1.06 }),
  groteskBody: make({ latin: "Space Grotesk", latinWeight: 500, bengali: "Hind Siliguri", bengaliWeight: 500, leading: 1.32 }),
  playfair: make({ latin: "Playfair Display", latinWeight: 700, bengali: "Tiro Bangla", bengaliWeight: 400, tracking: -0.01, leading: 1.12 }),
  playfairBlack: make({ latin: "Playfair Display", latinWeight: 900, bengali: "Noto Serif Bengali", bengaliWeight: 900, tracking: -0.015, leading: 1.04 }),
  serifBody: make({ latin: "Playfair Display", latinWeight: 500, bengali: "Tiro Bangla", bengaliWeight: 400, leading: 1.36 }),
  mono: make({ latin: "JetBrains Mono", latinWeight: 700, bengali: "Noto Sans Bengali", bengaliWeight: 700, tracking: -0.03, leading: 1.16, scale: 0.88 }),
  monoBody: make({ latin: "JetBrains Mono", latinWeight: 500, bengali: "Hind Siliguri", bengaliWeight: 500, leading: 1.4, scale: 0.88 }),
  comic: make({ latin: "Bangers", latinWeight: 400, bengali: "Atma", bengaliWeight: 700, tracking: 0.02, leading: 1.02, scale: 1.12, upper: true }),
  comicBody: make({ latin: "Fredoka", latinWeight: 600, bengali: "Atma", bengaliWeight: 600, leading: 1.26 }),
  rounded: make({ latin: "Fredoka", latinWeight: 600, bengali: "Baloo Da 2", bengaliWeight: 700, tracking: -0.01, leading: 1.08 }),
  roundedBody: make({ latin: "Fredoka", latinWeight: 500, bengali: "Baloo Da 2", bengaliWeight: 500, leading: 1.3 }),
  hand: make({ latin: "Caveat", latinWeight: 700, bengali: "Galada", bengaliWeight: 400, leading: 0.98, scale: 1.24 }),
  handBody: make({ latin: "Caveat", latinWeight: 600, bengali: "Atma", bengaliWeight: 500, leading: 1.12, scale: 1.2 }),
  pixel: make({ latin: "Press Start 2P", latinWeight: 400, bengali: "Baloo Da 2", bengaliWeight: 800, leading: 1.36, scale: 0.7, upper: true }),
  orbitron: make({ latin: "Orbitron", latinWeight: 900, bengali: "Noto Sans Bengali", bengaliWeight: 900, tracking: 0, leading: 1.1, scale: 0.86, upper: true }),
  orbitronBody: make({ latin: "Space Grotesk", latinWeight: 500, bengali: "Hind Siliguri", bengaliWeight: 600, leading: 1.32 }),
  poster: make({ latin: "Anton", latinWeight: 400, bengali: "Anek Bangla", bengaliWeight: 800, tracking: 0.004, leading: 1.1, scale: 1.08, upper: true }),
  outfit: make({ latin: "Outfit", latinWeight: 800, bengali: "Anek Bangla", bengaliWeight: 800, tracking: -0.03, leading: 1.06 }),
  outfitBold: make({ latin: "Outfit", latinWeight: 700, bengali: "Anek Bangla", bengaliWeight: 700, tracking: -0.025, leading: 1.1 }),
  outfitBody: make({ latin: "Outfit", latinWeight: 500, bengali: "Anek Bangla", bengaliWeight: 500, leading: 1.32 }),
  syne: make({ latin: "Syne", latinWeight: 800, bengali: "Anek Bangla", bengaliWeight: 800, tracking: -0.025, leading: 1.08, scale: 0.94 }),
  unbounded: make({ latin: "Unbounded", latinWeight: 800, bengali: "Noto Sans Bengali", bengaliWeight: 900, tracking: -0.03, leading: 1.14, scale: 0.8 }),
  instrument: make({ latin: "Instrument Serif", latinWeight: 400, bengali: "Tiro Bangla", bengaliWeight: 400, tracking: -0.015, leading: 1.04, scale: 1.14 }),
  painted: make({ latin: "Bangers", latinWeight: 400, bengali: "Galada", bengaliWeight: 400, tracking: 0.015, leading: 1.06, scale: 1.1 }),
  festive: make({ latin: "Playfair Display", latinWeight: 900, bengali: "Galada", bengaliWeight: 400, leading: 1.08 }),
};
