"use client";
import { create } from "zustand";
import { useLang } from "@/lib/i18n";
import { at } from "@/lib/site";
import { Button, Key, Modal, buttonClass } from "../ui";
import { startTour } from "./Tour";

const useOpen = create<{ open: boolean }>(() => ({ open: false }));
export const openShortcuts = () => useOpen.setState({ open: true });

export function Shortcuts() {
  const { L, lang } = useLang();
  const close = () => useOpen.setState({ open: false });
  const open = useOpen((s) => s.open);
  const groups: [string, [string, string][]][] = [
    [L("Anywhere", "যেকোনো জায়গায়"), [
      ["Ctrl K", L("Search everything", "সবকিছু খুঁজুন")],
      ["N", L("New video", "নতুন ভিডিও")],
      ["?", L("Help and this list", "সাহায্য ও এই তালিকা")],
    ]],
    [L("In the editor", "এডিটরে"), [
      ["Space", L("Play or pause", "চালান বা থামান")],
      ["← →", L("One frame back or forward", "এক ফ্রেম পেছনে বা সামনে")],
      ["Shift ← →", L("One second", "এক সেকেন্ড")],
      ["[ ]", L("Previous or next scene", "আগের বা পরের দৃশ্য")],
      ["S", L("Split the scene here", "দৃশ্যটি এখানে ভাগ করুন")],
      ["Delete", L("Delete the scene", "দৃশ্য মুছুন")],
      ["Ctrl Z", L("Undo", "আনডু")],
      ["Ctrl Shift Z", L("Redo", "রিডু")],
      ["Alt", L("Hold while dragging in the timeline to move a cut freely", "টাইমলাইনে কাট টানার সময় ধরে রাখলে শব্দে আটকাবে না")],
    ]],
    [L("While playing an interactive video", "ইন্টার‍্যাক্টিভ ভিডিও চলার সময়"), [
      ["1 2 3 4", L("Choose an answer or a card", "উত্তর বা কার্ড বাছুন")],
      ["← →", L("Previous or next scene", "আগের বা পরের দৃশ্য")],
      ["M", L("Sound on or off", "শব্দ চালু বা বন্ধ")],
    ]],
  ];
  return (
    <Modal open={open} onClose={close} title={L("Help and shortcuts", "সাহায্য ও শর্টকাট")}>
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <Button tone="primary" onClick={() => { close(); startTour(); }}>{L("Take the tour", "ঘুরে দেখুন")}</Button>
          <a className={buttonClass()} href={at(lang, "/guide")}>{L("Read the guide", "গাইড পড়ুন")}</a>
          <a className={buttonClass()} href={at(lang, "/guide/cloudflare-key")}>{L("Get a free AI key", "ফ্রি AI কী নিন")}</a>
        </div>
        {groups.map(([title, keys]) => (
          <section key={title}>
            <h3 className="mb-2 text-[14px] text-moss">{title}</h3>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 text-[15px]">
              {keys.map(([k, v]) => (
                <div key={k + v} className="contents">
                  <dt><Key>{k}</Key></dt>
                  <dd className="text-mist">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
