"use client";
import { useEffect, useRef, useState } from "react";
import { cx } from "../ui/classes";

/** What is on the page. A short line slides along to the part that is being read. */
export function Contents({ parts }: { parts: { id: string; title: string }[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [here, setHere] = useState(0);
  const [spot, setSpot] = useState<number | null>(null);
  useEffect(() => {
    const all = parts.map((p) => document.getElementById(p.id)!);
    // The part that has passed the upper third of the window last is the one being read.
    const look = () => {
      const at = all.findLastIndex((el) => el.getBoundingClientRect().top < innerHeight * 0.36);
      const end = scrollY + innerHeight > document.documentElement.scrollHeight - 40;
      setHere(end ? all.length - 1 : Math.max(0, at));
    };
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, [parts]);
  useEffect(() => {
    const measure = () => setSpot((list.current!.children[here] as HTMLElement).offsetTop);
    const ro = new ResizeObserver(measure);
    ro.observe(list.current!);
    return () => ro.disconnect();
  }, [here]);
  return (
    <div className="relative">
      <span aria-hidden className={cx("absolute top-[.62em] left-0 h-[5px] w-5 rounded-full bg-lime transition-transform duration-500 ease-(--ease-spring) max-lg:hidden", spot === null && "invisible")} style={{ transform: `translateY(${spot ?? 0}px)` }} />
      <ul ref={list} className="relative space-y-2.5 text-[16px]">
        {parts.map((p, i) => (
          <li key={p.id}>
            <a href={`#${p.id}`} aria-current={i === here ? "location" : undefined} className={cx("block transition-[color,padding] duration-300 hover:text-lime", i === here ? "text-mist lg:pl-8 lg:text-fog" : "text-mist")}>{p.title}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
