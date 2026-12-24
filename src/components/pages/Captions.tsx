"use client";
import { useState } from "react";
import { demoProjects } from "@/lib/demos";
import { useProjects } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { SocialPanel } from "../publish/SocialPanel";
import { SubtitlePanel } from "../publish/SubtitlePanel";
import { ThumbPanel } from "../publish/ThumbPanel";
import { Page } from "../shell/Shell";
import { Field } from "../ui";

export function CaptionsPage() {
  const { L } = useLang();
  const rows = useProjects();
  const [id, setId] = useState("");
  const mine = (rows ?? []).map((r) => r.data).filter((p) => p.scenes.length);
  const demos = demoProjects().filter((d) => !mine.some((p) => p.id === d.id));
  const list = [...mine, ...demos];
  const project = list.find((p) => p.id === id) ?? list[0];
  return (
    <Page title={L("Post kit", "পোস্ট কিট")} intro={L("A thumbnail, a caption with hashtags and a subtitle file for any video you have made.", "আপনার বানানো যেকোনো ভিডিওর জন্য থাম্বনেইল, হ্যাশট্যাগসহ ক্যাপশন আর সাবটাইটেল ফাইল।")}>
      {rows ? (
        <>
          <Field label={L("Video", "ভিডিও")} className="mb-9 max-w-md">
            <select className="field" value={project.id} onChange={(e) => setId(e.target.value)}>
              {list.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || L("Untitled video", "নামহীন ভিডিও")}
                  {p.isDemo ? L(" (demo)", " (ডেমো)") : ""}
                </option>
              ))}
            </select>
          </Field>
          <div key={project.id} className="grid grid-cols-1 items-start gap-x-8 gap-y-10 lg:grid-cols-2">
            <ThumbPanel project={project} />
            <div className="space-y-10">
              <SocialPanel project={project} />
              <SubtitlePanel project={project} />
            </div>
          </div>
        </>
      ) : null}
    </Page>
  );
}
