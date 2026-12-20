import type { ImageMap } from "./renderer/env";
import type { VideoProject } from "./schema";
import { getImage, imageIdsOf } from "./storage/db";

const cache = new Map<string, Promise<ImageBitmap | null>>();

export function loadImage(id: string): Promise<ImageBitmap | null> {
  let v = cache.get(id);
  if (!v) {
    v = getImage(id).then((row) => (row ? createImageBitmap(row.blob) : null)).catch(() => null);
    cache.set(id, v);
  }
  return v;
}

export async function loadImages(ids: string[]): Promise<ImageMap> {
  const map: ImageMap = new Map();
  await Promise.all(
    ids.map(async (id) => {
      const im = await loadImage(id);
      if (im) map.set(id, im);
    }),
  );
  return map;
}
export const loadProjectImages = (p: VideoProject) => loadImages(imageIdsOf(p));

/** Shrinks huge photos before saving. 2160 px is enough for a 1080p video with a slow zoom. */
export async function prepareImage(file: Blob): Promise<Blob> {
  if (file.type === "image/svg+xml") {
    // createImageBitmap cannot size every SVG, so rasterise through an <img>.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1024;
      const s = 1024 / Math.max(w, h);
      return await toBlob(w * s, h * s, (c, cw, ch) => c.drawImage(img, 0, 0, cw, ch), "image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error("This picture could not be opened. Try JPG, PNG or WebP.");
  });
  const max = 2160;
  if (Math.max(bmp.width, bmp.height) <= max) return file;
  const s = max / Math.max(bmp.width, bmp.height);
  return toBlob(bmp.width * s, bmp.height * s, (c, w, h) => c.drawImage(bmp, 0, 0, w, h), file.type === "image/png" ? "image/png" : "image/jpeg");
}

async function toBlob(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, type: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  draw(c, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("The picture could not be saved."))), type, 0.9));
}
