import type { ReactNode } from "react";
import { words, type Lang } from "@/lib/words";
import { cx } from "../ui/classes";

/**
 * Plain drawings of what to look for on Cloudflare's pages. They keep the real button names, in
 * English as Cloudflare shows them, and leave everything else out.
 */
const Bar = ({ w, dim }: { w: number; dim?: boolean }) => <span className={cx("block h-2.5 rounded-full", dim ? "bg-[#dfe5e2]" : "bg-[#c3cdc9]")} style={{ width: `${w}%` }} />;
const Press = ({ children, wait = 0 }: { children: ReactNode; wait?: number }) => (
  <span className="relative inline-block">
    <span aria-hidden className="absolute -inset-1.5 animate-[ring_2.4s_var(--ease-soft)_infinite] rounded-[8px] border-[3px] border-[#ff5a36]" style={{ animationDelay: `${wait}s` }} />
    <span className="relative block animate-[press_2.4s_ease-out_infinite] rounded-[6px] bg-[#1a56db] px-3.5 py-2 text-[14px] leading-none font-[620] whitespace-nowrap text-white" style={{ animationDelay: `${wait}s` }}>{children}</span>
  </span>
);

function Paper({ children, lang }: { children: ReactNode; lang: Lang }) {
  const { L } = words(lang);
  return (
    <figure data-in="hinge" className="w-full max-w-[460px] min-w-0">
      <div lang="en" className="rounded-[3px_3px_16px_16px] border-t-[5px] border-[#c3cdc9] bg-[#f7f9f8] p-5 text-[14px] leading-normal text-[#1c2925]">{children}</div>
      <figcaption className="mt-2 text-[13.500px] text-moss">{L("A simple drawing. The real page has more on it.", "সহজ করে আঁকা। আসল পাতায় আরও কিছু থাকবে।")}</figcaption>
    </figure>
  );
}

export type KeyArt = "rest" | "token" | "account" | "paste";
export function KeyDrawing({ art, lang }: { art: KeyArt; lang: Lang }) {
  const { L } = words(lang);
  if (art === "rest")
    return (
      <Paper lang={lang}>
        <p className="text-[18px] font-[700]">Workers AI</p>
        <div className="mt-3 space-y-2"><Bar w={88} dim /><Bar w={64} dim /></div>
        <div className="mt-5 flex flex-wrap items-center gap-5"><Press>Use REST API</Press><Bar w={26} /></div>
      </Paper>
    );
  if (art === "token")
    return (
      <Paper lang={lang}>
        <p className="font-[650]">Get API Token</p>
        <div className="mt-3"><Press>Create a Workers AI API Token</Press></div>
        <div className="mt-5 rounded-[8px] border-2 border-[#dfe5e2] bg-white p-3.5">
          {["Workers AI · Read", "Workers AI · Edit"].map((x) => (
            <p key={x} className="flex items-center gap-2 py-0.5"><span aria-hidden className="grid h-4 w-4 place-items-center rounded-[4px] bg-[#1c8a55] text-[11px] leading-none font-[800] text-white">✓</span>{x}</p>
          ))}
          <div className="mt-3.5 flex flex-wrap gap-4"><Press wait={0.5}>Create API Token</Press><Press wait={1}>Copy API Token</Press></div>
        </div>
      </Paper>
    );
  if (art === "account")
    return (
      <Paper lang={lang}>
        <p className="font-[650]">Get Account ID</p>
        <div className="mt-3 flex items-center gap-4">
          <span className="min-w-0 flex-1 truncate rounded-[6px] border-2 border-[#dfe5e2] bg-white px-3 py-1.5 font-mono text-[13px] text-[#6a7a74]">32 letters and digits</span>
          <Press>Copy</Press>
        </div>
      </Paper>
    );
  return (
    <figure data-in="hinge" className="w-full max-w-[460px] min-w-0">
      <div className="panel p-5 pt-6">
        <p className="text-[14px] font-medium text-mist">{L("API token", "API টোকেন")}</p>
        <p aria-hidden className="mt-1.5 rounded-[5px_5px_12px_12px] bg-ink-deep px-3 py-2 font-mono tracking-[.2em]">••••••••••••••••</p>
        <p className="mt-3 text-[14px] font-medium text-mist">Account ID</p>
        <p aria-hidden className="mt-1.5 rounded-[5px_5px_12px_12px] bg-ink-deep px-3 py-2 font-mono tracking-[.2em]">••••••••••••••••</p>
        <p className="mt-4 inline-block rounded-[4px_4px_13px_13px] bg-lime px-4 py-2 text-[15px] font-[620] text-ink">{L("Test and save", "পরীক্ষা করে সেভ করুন")}</p>
      </div>
    </figure>
  );
}
