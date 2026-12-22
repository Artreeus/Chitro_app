"use client";
import { create } from "zustand";
import { explain } from "../cloudflare/errors";
import { exportPage } from "../export/page";
import { exportVideo, type ExportProgress, type ExportResult } from "../export/video";
import { downloadBlob, safeName } from "../format";
import type { Note } from "../ai/scenes";
import { DIMENSIONS, type Aspect, type VideoProject } from "../schema";
import { putRender } from "../storage/db";

export interface ExportItem {
  aspect: Aspect;
  state: "waiting" | "working" | "done";
  progress: ExportProgress | null;
  result: ExportResult | null;
  seconds: number;
}
interface ExportState {
  projectId: string;
  running: boolean;
  items: ExportItem[];
  error: Note | null;
}
export const useExporter = create<ExportState>(() => ({ projectId: "", running: false, items: [], error: null }));

let ctrl: AbortController | null = null;
const patch = (i: number, p: Partial<ExportItem>) => useExporter.setState((s) => ({ items: s.items.map((x, k) => (k === i ? { ...x, ...p } : x)) }));

export const fileName = (name: string, r: Pick<ExportResult, "width" | "height" | "ext">) => `${safeName(name)}-${r.width}x${r.height}.${r.ext}`;

export const exporter = {
  /** The interactive version: one web page with everything inside. */
  async page(project: VideoProject): Promise<Blob | null> {
    if (useExporter.getState().running) return null;
    useExporter.setState({ projectId: project.id, running: true, error: null, items: [] });
    try {
      const blob = await exportPage(project);
      downloadBlob(blob, `${safeName(project.name)}.html`);
      const { w, h } = DIMENSIONS[project.aspect];
      await putRender({ projectId: project.id, name: project.name, blob, mime: "text/html", ext: "html", width: w, height: h, fps: 30, duration: project.duration }).catch(() => {});
      return blob;
    } catch (e) {
      useExporter.setState({ error: explain(e) });
      return null;
    } finally {
      useExporter.setState({ running: false });
    }
  },
  cancel(): void {
    ctrl?.abort();
  },
  async start(project: VideoProject, o: { quality: 720 | 1080; fps: 30 | 60; aspects: Aspect[] }): Promise<void> {
    if (useExporter.getState().running) return;
    const mine = (ctrl = new AbortController());
    useExporter.setState({ projectId: project.id, running: true, error: null, items: o.aspects.map((aspect) => ({ aspect, state: "waiting", progress: null, result: null, seconds: 0 })) });
    const title = document.title;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    // Keeps a laptop or phone from sleeping halfway through.
    const wake = await navigator.wakeLock?.request("screen").catch(() => null);
    try {
      for (let i = 0; i < o.aspects.length; i++) {
        const p = { ...project, aspect: o.aspects[i] };
        const t0 = performance.now();
        patch(i, { state: "working" });
        const result = await exportVideo(
          p,
          o,
          (progress) => {
            patch(i, { progress });
            document.title = `${Math.round((progress.frame / progress.frames) * 100)}% · ${title}`;
          },
          mine.signal,
        );
        patch(i, { state: "done", result, seconds: (performance.now() - t0) / 1000 });
        downloadBlob(result.blob, fileName(project.name, result));
        await putRender({ projectId: project.id, name: project.name, blob: result.blob, mime: result.mime, ext: result.ext, width: result.width, height: result.height, fps: o.fps, duration: project.duration }).catch(() => {
          useExporter.setState({ error: { en: "The video downloaded, but there was no room to keep a copy in My Videos.", bn: "ভিডিও ডাউনলোড হয়েছে, কিন্তু আমার ভিডিওতে কপি রাখার জায়গা ছিল না।" } });
        });
      }
    } catch (e) {
      if (!mine.signal.aborted) useExporter.setState({ error: explain(e) });
      useExporter.setState((s) => ({ items: s.items.filter((x) => x.state === "done") }));
    } finally {
      document.title = title;
      window.removeEventListener("beforeunload", guard);
      void wake?.release().catch(() => {});
      if (ctrl === mine) ctrl = null;
      useExporter.setState({ running: false });
    }
  },
};
