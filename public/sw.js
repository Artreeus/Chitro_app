/*
 * Keeps Chitro working without the internet.
 * Pages come from the network when there is one, and from the last visit when there is not.
 * Built files never change under the same name, so those come from the cache first.
 * Nothing under /api is ever stored: keys and AI answers pass straight through.
 */
const PAGES = "chitro-pages-3";
const FILES = "chitro-files-1";
const ROUTES = ["/", "/bn", "/guide", "/bn/guide", "/guide/cloudflare-key", "/bn/guide/cloudflare-key", "/app", "/templates", "/themes", "/videos", "/captions", "/settings", "/studio"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("chitro-") && name !== PAGES && name !== FILES) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

/** Fetches everything the app may need, a few files at a time, and drops files of older versions. */
async function warm() {
  const files = await caches.open(FILES);
  const pages = await caches.open(PAGES);
  const res = await fetch("/_next/static/chitro-files.json", { cache: "no-store" });
  if (!res.ok) return;
  const list = await res.json();
  const want = new Set(list.map((x) => new URL(x, self.location.origin).href));
  const have = new Set((await files.keys()).map((r) => r.url));
  const todo = [...want].filter((u) => !have.has(u));
  while (todo.length) {
    await Promise.all(
      todo.splice(0, 4).map(async (u) => {
        const r = await fetch(u).catch(() => null);
        if (r && r.ok) await files.put(u, r);
      }),
    );
  }
  for (const route of ROUTES) {
    const r = await fetch(route).catch(() => null);
    if (r && r.ok) await pages.put(route, r);
  }
  for (const u of have) if (!want.has(u) && !u.includes("/stills/")) await files.delete(u);
}
let warming = null;
self.addEventListener("message", (e) => {
  if (e.data !== "warm") return;
  warming ??= warm().catch(() => {}).finally(() => (warming = null));
  e.waitUntil(warming);
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    e.respondWith(
      (async () => {
        try {
          const r = await fetch(request);
          if (r.ok && ROUTES.includes(url.pathname)) {
            const copy = r.clone();
            e.waitUntil(caches.open(PAGES).then((c) => c.put(url.pathname, copy)));
          }
          return r;
        } catch (err) {
          const kept = (await caches.match(url.pathname)) || (await caches.match("/app"));
          if (kept) return kept;
          throw err;
        }
      })(),
    );
    return;
  }
  const built = url.pathname.startsWith("/_next/static/") && !url.pathname.endsWith("chitro-files.json");
  const own = /^\/(player|icons|stills)\//.test(url.pathname) || url.pathname === "/manifest.webmanifest";
  if (!built && !own) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(FILES);
      const kept = await cache.match(request.url);
      if (kept && built) return kept;
      try {
        const r = await fetch(request);
        // The development server reuses names, so only files marked as never changing are kept.
        if (r.ok && (own || /immutable/.test(r.headers.get("cache-control") || ""))) {
          const copy = r.clone();
          e.waitUntil(cache.put(request.url, copy));
        }
        return r;
      } catch (err) {
        if (kept) return kept;
        throw err;
      }
    })(),
  );
});
