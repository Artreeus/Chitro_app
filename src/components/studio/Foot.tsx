"use client";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { buttonClass, cx } from "../ui";

/** How a button looks when it hangs from the bar's own line. */
export const hung = "-mt-[5px] h-[54px]! rounded-[0_0_17px_17px]!";

/**
 * The bar under every step: back on the left, the one way forward on the right. It is always in the
 * same place, so nobody has to look for how to go on.
 */
export function Foot({ onBack, note, children }: { onBack?: () => void; note?: ReactNode; children: ReactNode }) {
  const { L } = useLang();
  return (
    <div data-foot className="sticky bottom-0 z-30 mt-auto shrink-0 border-t-[5px] border-line-2 bg-ink pb-[max(10px,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[1480px] items-start gap-2 px-4 sm:gap-3 sm:px-6 lg:px-9">
        {onBack ? (
          <button type="button" onClick={onBack} className={cx(buttonClass("ghost"), hung, "max-sm:px-2.5!")}>
            <ArrowLeft size={18} aria-hidden /> <span className="max-[430px]:sr-only">{L("Back", "পেছনে")}</span>
          </button>
        ) : null}
        <div className="ml-auto flex min-w-0 items-start gap-2 sm:gap-3">
          {note ? <p className="max-w-[56ch] pt-3 pr-2 text-right text-[14.500px] leading-snug text-mist max-md:hidden">{note}</p> : null}
          {children}
        </div>
      </div>
    </div>
  );
}
