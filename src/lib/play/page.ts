import { icons } from "lucide";
import { ensureFonts } from "../renderer/fonts";
import type { VideoProject } from "../schema";
import { mountPlayer } from "./mount";

/** What the studio writes into an exported page. */
export interface PageData {
  project: VideoProject;
  images: Record<string, string>;
  voice: string | null;
  music: string | null;
  musicVolume: number;
  icons: Record<string, unknown>;
}

async function open(): Promise<void> {
  const data = JSON.parse(document.getElementById("chitro-data")!.textContent!) as PageData;
  Object.assign(icons, data.icons);
  const images = new Map<string, HTMLImageElement>();
  await Promise.all([
    ensureFonts(data.project.themeId),
    ...Object.entries(data.images).map(async ([id, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode().catch(() => {});
      images.set(id, img);
    }),
  ]);
  document.getElementById("chitro-wait")?.remove();
  mountPlayer(document.getElementById("chitro")!, { ...data, owns: window === window.top, images, voice: file(data.voice), music: file(data.music) });
}

/** A long data URL cannot be searched in by every browser. A file in memory can. */
function file(url: string | null): string | null {
  if (!url) return null;
  const [head, body] = url.split(",");
  const bin = atob(body);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: head.slice(5).split(";")[0] }));
}

void open();
