import { type Ctx } from "@/lib/renderer/math";
import { FACE, PALETTE as C, clip, sentence, type Film } from "./film";

/** The picture that appears when someone shares a link: 1200 by 630, readable at the size of a stamp. */
export const COVER = { W: 1200, H: 630 };
export function cover(ctx: Ctx, f: Film): void {
  const { W, H } = COVER;
  const bn = f.lang === "bn";
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, H);
  const y = 74;
  const hung = [
    { theme: "balloon-party", x: 672, drop: 52, turn: -2.4 },
    { theme: "rickshaw-art", x: 930, drop: 84, turn: 2 },
  ];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, W, H);
  ctx.clip();
  for (const p of hung) {
    const w = 228;
    const h = (w * 16) / 9;
    ctx.save();
    ctx.translate(p.x + w / 2, y);
    ctx.rotate((p.turn * Math.PI) / 180);
    ctx.fillStyle = C.line;
    for (const s of [-0.34, 0.34]) ctx.fillRect(s * w - 2, 0, 4, p.drop + 6);
    ctx.beginPath();
    ctx.roundRect(-w / 2, p.drop, w, h, [4, 4, 20, 20]);
    ctx.clip();
    ctx.drawImage(clip(sentence(f, p.theme, "9:16"), 2.4, 476), -w / 2, p.drop, w, h);
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = C.lime;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.letterSpacing = "0px";
  ctx.font = `800 218px ${FACE}`;
  ctx.fontStretch = "semi-condensed";
  // The name hangs from the line by its own headstroke.
  ctx.fillText("চিত্র", 56, y + 218 * 0.654);
  // As thick as the headstroke of these letters, so that name and line are one shape.
  ctx.fillRect(0, y, W, 218 * 0.1245);
  ctx.fillStyle = C.fog;
  const rows = bn ? ["ফ্রি মোশন গ্রাফিক্স", "ভিডিও মেকার"] : ["Free motion graphics", "video maker"];
  const size = bn ? 82 : 86;
  ctx.font = `800 ${size}px ${FACE}`;
  ctx.fontStretch = "condensed";
  if (!bn) ctx.letterSpacing = `${-0.02 * size}px`;
  rows.forEach((r, i) => ctx.fillText(r, 58, 418 + i * size * (bn ? 1.12 : 0.95)));
  ctx.letterSpacing = "0px";
  ctx.fillStyle = C.mist;
  ctx.font = `500 30px ${FACE}`;
  ctx.fontStretch = "normal";
  ctx.fillText(bn ? "ওয়াটারমার্ক নেই। অ্যাকাউন্ট লাগে না।" : "No watermark. No sign-up. English and বাংলা.", 58, 578);
}
