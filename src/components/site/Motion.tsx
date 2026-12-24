"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { watch } from "@/lib/ui/arrive";
import { setCalm, useAsked, useCalm } from "@/lib/ui/calm";
import { words, type Lang } from "@/lib/words";

/** Everything marked with `data-in` on the page enters as it is reached. */
export function Motion() {
  const here = usePathname();
  useEffect(() => watch(document), [here]);
  return null;
}

/** One button that makes the whole site stand still, for those who read better that way. */
export function StandStill({ lang, className }: { lang: Lang; className?: string }) {
  const { L } = words(lang);
  const calm = useCalm();
  const asked = useAsked();
  if (asked) return null;
  return (
    <button type="button" onClick={() => setCalm(!calm)} className={className}>
      {calm ? L("Let things move again", "আবার নড়াচড়া চালু করুন") : L("Stop the movement", "নড়াচড়া বন্ধ করুন")}
    </button>
  );
}
