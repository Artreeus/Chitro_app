import Dexie, { type EntityTable } from "dexie";
import { settings } from "../cloudflare/store";
import { VideoProjectSchema, uid, type VideoProject } from "../schema";

/** Everything lives in the browser's own IndexedDB. No server ever stores a project. */

export interface ProjectRow {
  id: string;
  name: string;
  updatedAt: number;
  data: VideoProject;
  thumb: Blob | null;
  /** Set while the video lies in the bin. */
  deletedAt?: number;
}
export type VersionWhy = "opened" | "auto" | "redesign" | "restore";
/** An earlier state of a video, kept so that nothing is lost for good. */
export interface VersionRow {
  id: string;
  projectId: string;
  at: number;
  why: VersionWhy;
  data: VideoProject;
}
export interface AudioRow {
  id: string;
  name: string;
  blob: Blob;
  duration: number;
  createdAt: number;
}
export interface ImageRow {
  id: string;
  name: string;
  blob: Blob;
  createdAt: number;
}
export interface RenderRow {
  id: string;
  projectId: string;
  name: string;
  blob: Blob;
  mime: string;
  ext: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  size: number;
  createdAt: number;
}

class StudioDB extends Dexie {
  projects!: EntityTable<ProjectRow, "id">;
  audio!: EntityTable<AudioRow, "id">;
  images!: EntityTable<ImageRow, "id">;
  renders!: EntityTable<RenderRow, "id">;
  versions!: EntityTable<VersionRow, "id">;

  constructor() {
    super("chitro-studio");
    this.version(1).stores({
      projects: "id, updatedAt, name",
      audio: "id, createdAt",
      images: "id, createdAt",
      renders: "id, projectId, createdAt",
    });
    this.version(2).stores({ versions: "id, projectId, at" });
  }
}

let instance: StudioDB | null = null;
export function db(): StudioDB {
  if (!instance) instance = new StudioDB();
  return instance;
}

/** Ask the browser not to evict our data when the disk gets full. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{ used: number; quota: number }> {
  const e = await navigator.storage?.estimate?.().catch(() => null);
  return { used: e?.usage ?? 0, quota: e?.quota ?? 0 };
}

/* ---------------------------------------------------------------- projects */

export async function saveProject(project: VideoProject, thumb?: Blob | null): Promise<void> {
  const row = await db().projects.get(project.id);
  await db().projects.put({
    id: project.id,
    name: project.name,
    updatedAt: project.updatedAt,
    data: project,
    thumb: thumb === undefined ? (row?.thumb ?? null) : thumb,
    ...(row?.deletedAt ? { deletedAt: row.deletedAt } : {}),
  });
}

export async function loadProject(id: string): Promise<VideoProject | null> {
  const row = await db().projects.get(id);
  if (!row) return null;
  const parsed = VideoProjectSchema.safeParse(row.data);
  return parsed.success ? parsed.data : null;
}

export async function duplicateProject(id: string, patch: Partial<VideoProject> = {}): Promise<string | null> {
  const row = await db().projects.get(id);
  if (!row) return null;
  const now = Date.now();
  const data: VideoProject = { ...row.data, isDemo: false, ...patch, id: uid("pr"), createdAt: now, updatedAt: now };
  await db().projects.put({ id: data.id, name: data.name, updatedAt: now, data, thumb: row.thumb });
  return data.id;
}

export const BIN_DAYS = 30;
/** Moves a video to the bin, or takes it out again. Nothing is erased yet. */
export async function binProject(id: string, away: boolean): Promise<void> {
  await db().projects.update(id, { deletedAt: away ? Date.now() : undefined });
}

/** Erases the project, its exports and versions, and any audio or image no other project still uses. */
export async function deleteProject(id: string): Promise<void> {
  const d = db();
  await d.transaction("rw", d.projects, d.audio, d.images, d.renders, d.versions, async () => {
    const mine = [await d.projects.get(id), ...(await d.versions.where("projectId").equals(id).toArray())].filter((r) => !!r).map((r) => r.data);
    await d.projects.delete(id);
    await d.renders.where("projectId").equals(id).delete();
    await d.versions.where("projectId").equals(id).delete();
    const { audio, images } = await inUse(d);
    await d.audio.bulkDelete(mine.map((p) => p.audioId).filter((x): x is string => !!x && !audio.has(x)));
    await d.images.bulkDelete(mine.flatMap(imageIdsOf).filter((x) => !images.has(x)));
  });
}

/** Every recording and picture that a video, or an earlier version of one, still needs. */
async function inUse(d: StudioDB): Promise<{ audio: Set<string | null>; images: Set<string> }> {
  const all = [...(await d.projects.toArray()), ...(await d.versions.toArray())].map((r) => r.data);
  return { audio: new Set(all.map((p) => p.audioId)), images: new Set([...all.flatMap(imageIdsOf), settings.get().logoId ?? ""]) };
}

/* ---------------------------------------------------------------- versions */

const KEEP_VERSIONS = 25;
/** Remembers how a video looks right now. Does nothing when it has not changed since the last time. */
export async function keepVersion(p: VideoProject, why: VersionWhy): Promise<void> {
  if (!p.scenes.length && !p.script.trim()) return;
  const d = db();
  await d.transaction("rw", d.versions, async () => {
    const old = await d.versions.where("projectId").equals(p.id).sortBy("at");
    if (old.at(-1)?.data.updatedAt === p.updatedAt) return;
    await d.versions.put({ id: uid("ve"), projectId: p.id, at: Date.now(), why, data: p });
    await d.versions.bulkDelete(old.slice(0, Math.max(0, old.length + 1 - KEEP_VERSIONS)).map((v) => v.id));
  });
}
export const versionsOf = (projectId: string) => db().versions.where("projectId").equals(projectId).reverse().sortBy("at");

export function imageIdsOf(p: VideoProject): string[] {
  // Rows written by older versions have no second picture.
  const ids = p.scenes.flatMap((s) => [s.imageId, s.image2Id]).filter((x): x is string => !!x);
  if (p.options.logoId) ids.push(p.options.logoId);
  return [...new Set(ids)];
}

/* ------------------------------------------------------------------ assets */

export async function putAudio(blob: Blob, name: string, duration: number): Promise<string> {
  const id = uid("au");
  await db().audio.put({ id, blob, name, duration, createdAt: Date.now() });
  return id;
}
export const getAudio = (id: string) => db().audio.get(id);

export async function putImage(blob: Blob, name: string): Promise<string> {
  const id = uid("im");
  await db().images.put({ id, blob, name, createdAt: Date.now() });
  return id;
}
export const getImage = (id: string) => db().images.get(id);

export async function putRender(row: Omit<RenderRow, "id" | "createdAt" | "size">): Promise<string> {
  const id = uid("rn");
  await db().renders.put({ ...row, id, size: row.blob.size, createdAt: Date.now() });
  return id;
}

/** Empties the bin of old videos, then drops recordings and pictures that nothing has used for a day. */
export async function cleanUp(): Promise<void> {
  const d = db();
  const old = Date.now() - 86_400_000;
  const gone = Date.now() - BIN_DAYS * 86_400_000;
  for (const r of await d.projects.filter((x) => !!x.deletedAt && x.deletedAt < gone).toArray()) await deleteProject(r.id);
  await d.transaction("rw", d.projects, d.audio, d.images, d.versions, async () => {
    const { audio, images } = await inUse(d);
    await d.audio.bulkDelete((await d.audio.where("createdAt").below(old).primaryKeys()).filter((x) => !audio.has(x)));
    await d.images.bulkDelete((await d.images.where("createdAt").below(old).primaryKeys()).filter((x) => !images.has(x)));
  });
}

/* ------------------------------------------------------------------ backup */

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

function dataUrlToBlob(url: string): Blob {
  const m = /^data:([^;,]*)[^,]*;base64,([\s\S]*)$/.exec(url);
  if (!m) throw new Error("This backup has a damaged media file.");
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: m[1] || "application/octet-stream" });
}

interface BackupFile {
  kind: "chitro-backup";
  version: 1;
  exportedAt: string;
  projects: VideoProject[];
  audio: { id: string; name: string; duration: number; data: string }[];
  images: { id: string; name: string; data: string }[];
}

export async function exportBackup(projectIds?: string[]): Promise<Blob> {
  const rows = (await db().projects.toArray()).filter((r) => (projectIds ? projectIds.includes(r.id) : !r.deletedAt));
  const audioIds = [...new Set(rows.map((r) => r.data.audioId).filter((x): x is string => !!x))];
  const imageIds = [...new Set(rows.flatMap((r) => imageIdsOf(r.data)))];
  const audio = (await db().audio.bulkGet(audioIds)).filter((a): a is AudioRow => !!a);
  const images = (await db().images.bulkGet(imageIds)).filter((a): a is ImageRow => !!a);
  const file: BackupFile = {
    kind: "chitro-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: rows.map((r) => r.data),
    audio: await Promise.all(
      audio.map(async (a) => ({ id: a.id, name: a.name, duration: a.duration, data: await toBase64(a.blob) })),
    ),
    images: await Promise.all(images.map(async (a) => ({ id: a.id, name: a.name, data: await toBase64(a.blob) }))),
  };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

/** Restores a backup next to what is already here. An existing project is replaced only by a newer copy. */
export async function importBackup(file: Blob): Promise<{ added: number; skipped: number }> {
  let raw: BackupFile;
  try {
    raw = JSON.parse(await file.text()) as BackupFile;
  } catch {
    throw new Error("This file is not a Chitro backup.");
  }
  if (raw?.kind !== "chitro-backup" || !Array.isArray(raw.projects)) throw new Error("This file is not a Chitro backup.");
  const d = db();
  let added = 0;
  let skipped = 0;
  for (const a of raw.audio ?? [])
    await d.audio.put({ id: a.id, name: a.name, duration: a.duration, blob: dataUrlToBlob(a.data), createdAt: Date.now() });
  for (const im of raw.images ?? [])
    await d.images.put({ id: im.id, name: im.name, blob: dataUrlToBlob(im.data), createdAt: Date.now() });
  for (const p of raw.projects) {
    const parsed = VideoProjectSchema.safeParse(p);
    const existing = parsed.success ? await d.projects.get(parsed.data.id) : null;
    if (!parsed.success || (existing && existing.updatedAt >= parsed.data.updatedAt)) {
      skipped++;
      continue;
    }
    await saveProject(parsed.data, null);
    added++;
  }
  return { added, skipped };
}
