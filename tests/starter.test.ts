import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
const shelf = new Map<string, Response>();
beforeEach(() => {
  store.clear();
  shelf.clear();
  vi.resetModules();
  vi.stubGlobal("sessionStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  vi.stubGlobal("caches", {
    open: async () => ({ match: async (k: string) => shelf.get(k), put: async (k: string, r: Response) => void shelf.set(k, r), delete: async (k: string) => shelf.delete(k) }),
    delete: async () => (shelf.clear(), true),
  });
});
const load = async () => (await import("@/lib/studio/starter")).starter;

describe("handing words over to the studio", () => {
  it("gives them once", async () => {
    const starter = await load();
    void starter.give({ text: "Hello there", go: true });
    expect(starter.take()).toMatchObject({ text: "Hello there", go: true });
    expect(starter.take()).toBeNull();
  });
  it("survives a full page load", async () => {
    await (await load()).give({ text: "আগে চা", go: true, aspect: "1:1" });
    vi.resetModules(); // memory is gone, storage is not
    const after = await load();
    expect(after.take()).toMatchObject({ text: "আগে চা", go: true, aspect: "1:1" });
    expect(after.take()).toBeNull();
  });
  it("brings a voice file back after a full page load", async () => {
    await (await load()).give({ audio: new File(["sound"], "me.mp3") });
    vi.resetModules();
    const file = await (await load()).take()?.audio;
    expect(file?.name).toBe("me.mp3");
    expect(await file?.text()).toBe("sound");
    expect(shelf.size).toBe(0);
  });
});
