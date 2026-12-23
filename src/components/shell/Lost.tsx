"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { Button, buttonClass } from "../ui";
import { Fallen } from "./Fallen";
import { openFinder } from "./Finder";

export function Lost() {
  const { L, N } = useLang();
  return (
    <Fallen
      sign={N("404")}
      title={L("Nothing hangs here", "এখানে কিছু ঝোলানো নেই")}
      actions={
        <>
          <Link href="/app" className={buttonClass("primary", "lg")}>{L("Go home", "হোমে যান")}</Link>
          <Button size="lg" icon={Search} onClick={() => openFinder()}>{L("Search", "খুঁজুন")}</Button>
        </>
      }
    >
      <p>{L("The address may be mistyped, or the page may have moved.", "ঠিকানায় ভুল থাকতে পারে, অথবা পেজটি সরানো হয়েছে।")}</p>
    </Fallen>
  );
}
