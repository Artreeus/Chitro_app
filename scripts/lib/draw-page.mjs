/** Opens one of the pages in `film/` in the Chrome or Edge that is already on this computer, and saves what it draws. */
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!browser) throw new Error("Chrome or Edge was not found. Set CHROME_PATH to its program file.");

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".woff": "font/woff" };

/** Bundles `film/<entry>.ts` into a folder of its own. */
export async function studio(entry, outDir) {
  const work = await mkdtemp(path.join(tmpdir(), "chitro-film-"));
  await mkdir(outDir, { recursive: true });
  await build({ entryPoints: { main: path.join(root, `film/${entry}.ts`) }, outdir: work, bundle: true, format: "esm", target: "es2022", tsconfig: path.join(root, "tsconfig.json"), loader: { ".woff2": "file", ".woff": "file" }, assetNames: "[name]", logLevel: "warning" });
  const saved = [];
  /** Runs the page once with these settings and waits until it says that it is done. */
  async function draw(name, settings) {
    let finish;
    const done = new Promise((r) => (finish = r));
    let failed = "";
    const server = createServer(async (req, res) => {
      const u = new URL(req.url, "http://localhost");
      if (req.method === "POST") {
        const parts = [];
        for await (const c of req) parts.push(c);
        const body = Buffer.concat(parts);
        if (u.pathname === "/save") {
          const file = path.join(outDir, path.basename(u.searchParams.get("name")));
          await writeFile(file, body);
          saved.push(file);
        } else if (u.pathname === "/log") {
          const text = body.toString();
          if (text.startsWith("FAILED")) failed = text;
          console.log(text);
        }
        res.end();
        if (u.pathname === "/done") finish();
        return;
      }
      if (u.pathname === "/") return res.setHeader("Content-Type", "text/html").end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/main.css"><script type="module" src="/main.js"></script>');
      const file = path.join(work, path.basename(u.pathname));
      if (!existsSync(file)) return res.writeHead(404).end();
      res.setHeader("Content-Type", TYPES[path.extname(file)] ?? "application/octet-stream").end(await readFile(file));
    }).listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    const query = new URLSearchParams(settings);
    const profile = path.join(work, `profile-${name}`);
    const chrome = spawn(browser, ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `http://127.0.0.1:${server.address().port}/?${query}`], { stdio: "ignore" });
    const limit = setTimeout(() => ((failed = `${name} took longer than 15 minutes.`), finish()), 15 * 60_000);
    await done;
    clearTimeout(limit);
    chrome.kill();
    server.close();
    server.closeAllConnections();
    if (failed) throw new Error(failed);
  }
  const close = async () => {
    await new Promise((r) => setTimeout(r, 800));
    await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }).catch(() => {});
  };
  return { draw, saved, close };
}
