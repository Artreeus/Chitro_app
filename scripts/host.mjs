/**
 * Free hosting on Cloudflare Workers.
 *   npm run host           builds the ready files into `out`
 *   npm run host:try       builds them and opens them on this computer, in Cloudflare's own server program
 *   npm run host:publish   builds them and puts them on the internet, in your Cloudflare account
 *   npm run host:remove    takes them off the internet again
 *   ... -- --site=https://example.com   the address, when it is not the free workers.dev one
 *   ... -- --no-build                   uses the files that are already in `out`
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { KEEP_A_DAY, KEEP_FOREVER, NEVER_KEEP, SLOW_TO_CHANGE, secure } from "../src/lib/security/headers.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const need = createRequire(import.meta.url);
const args = process.argv.slice(2);
const what = args.find((a) => !a.startsWith("-")) ?? "build";
if (!["build", "try", "publish", "remove"].includes(what)) stop(`"${what}" is not one of: try, publish, remove.`);

const SAVED = ".wrangler/site.txt";
const OUT = "out";

function stop(why) {
  console.error(`\n${why}\n`);
  process.exit(1);
}
function run(file, more, env = {}, quiet = false) {
  return spawnSync(process.execPath, [file, ...more], { cwd: root, env: { ...process.env, ...env }, stdio: quiet ? ["inherit", "pipe", "pipe"] : "inherit", encoding: "utf8" });
}
/**
 * Cloudflare's tool reads .env.local too, and would take the AI key in it for a key that may publish.
 * So it gets an empty file instead, and none of these names.
 */
function wrangler(more, env = {}, quiet = false) {
  mkdirSync(".wrangler", { recursive: true });
  writeFileSync(".wrangler/empty.env", "");
  const clean = { WRANGLER_SEND_METRICS: "false", ...env };
  for (const name of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "CF_API_TOKEN", "CF_ACCOUNT_ID"]) clean[name] = undefined;
  return run(path.join(path.dirname(need.resolve("wrangler/package.json")), "bin/wrangler.js"), [...more, "--env-file", ".wrangler/empty.env"], clean, quiet);
}

/** The public address: from the command, then .env.local, then the one Cloudflare gave last time. */
function address() {
  // PowerShell drops the "--" before the options, and npm then keeps them to itself.
  const given = args.find((a) => a.startsWith("--site="))?.slice(7) ?? process.env.npm_config_site;
  const own = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")).NEXT_PUBLIC_SITE_URL : "";
  const known = given || own || (existsSync(SAVED) ? readFileSync(SAVED, "utf8").trim() : "");
  if (!known) return "";
  const u = URL.canParse(known) ? new URL(known) : URL.canParse(`https://${known}`) ? new URL(`https://${known}`) : null;
  if (!u || u.protocol !== "https:") stop(`The address "${known}" should look like https://example.com`);
  return u.origin;
}

/**
 * Next.js names the small files behind each page "__next.group.page.txt". On Windows it writes folders
 * where the dots should be, and moving from page to page would fail.
 */
function straighten(dir) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const here = path.join(dir, d.name);
    if (!d.name.startsWith("__next.")) {
      if (d.name !== "_next") straighten(here);
      continue;
    }
    for (const f of readdirSync(here, { recursive: true, withFileTypes: true })) if (f.isFile()) renameSync(path.join(f.parentPath, f.name), path.join(dir, [d.name, ...path.relative(here, path.join(f.parentPath, f.name)).split(path.sep)].join(".")));
    rmSync(here, { recursive: true });
  }
}

function build(site) {
  const env = { CHITRO_BUILD: "files", ...(site ? { NEXT_PUBLIC_SITE_URL: site } : {}) };
  for (const [file, more] of [["scripts/build-player.mjs", []], ["node_modules/next/dist/bin/next", ["build"]], ["scripts/list-files.mjs", [`${OUT}/_next/static`]]]) if (run(file, more, env).status !== 0) stop("The app could not be built. The message above says why.");

  if (!existsSync(`${OUT}/lost.html`)) stop("The page for wrong addresses is missing.");
  copyFileSync(`${OUT}/lost.html`, `${OUT}/404.html`);
  for (const f of readdirSync(OUT)) if (/^(lost|_not-found)(\.|$)/.test(f)) rmSync(path.join(OUT, f), { recursive: true });

  straighten(OUT);
  for (const page of ["", "app/", "studio/", "bn/guide/"]) if (!readdirSync(path.join(OUT, page)).some((f) => /^__next\..*__PAGE__\.txt$/.test(f))) stop(`The files for moving to /${page} are missing.`);

  const rule = (where, headers) => `${where}\n${headers.map(([k, v]) => `  ${k}: ${v}`).join("\n")}`;
  const rules = [
    rule("/*", secure()),
    rule("/_next/static/*", [["Cache-Control", KEEP_FOREVER]]),
    ...SLOW_TO_CHANGE.map((d) => rule(`/${d}/*`, [["Cache-Control", KEEP_A_DAY]])),
    rule("/sw.js", [["Cache-Control", NEVER_KEEP]]),
  ];
  writeFileSync(`${OUT}/_headers`, `${rules.join("\n\n")}\n`);

  const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => [path.join(d.parentPath, d.name), statSync(path.join(d.parentPath, d.name)).size]);
  // The free plan's own limits: https://developers.cloudflare.com/workers/platform/limits/#static-assets
  const big = files.find(([, size]) => size > 25 * 1048576);
  if (big) stop(`${big[0]} is larger than 25 MB, which Cloudflare does not accept.`);
  if (files.length > 20_000) stop(`There are ${files.length} files. The free plan takes 20,000.`);
  console.log(`\nReady in "${OUT}": ${files.length} files, ${(files.reduce((n, f) => n + f[1], 0) / 1048576).toFixed(0)} MB${site ? `, for ${site}` : ""}`);
}

/** Sends everything to Cloudflare and returns the address it can be seen at. */
function send() {
  const note = path.resolve(".wrangler/published.jsonl");
  rmSync(note, { force: true });
  if (wrangler(["deploy"], { WRANGLER_OUTPUT_FILE_PATH: note }).status !== 0) stop("Cloudflare did not accept it. The message above says why. Nothing that was online before has changed.");
  const lines = existsSync(note) ? readFileSync(note, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const seen = lines.filter((l) => l.type === "deploy").flatMap((l) => l.targets ?? []).find((t) => /\.workers\.dev/.test(t));
  return seen ? new URL(seen.startsWith("http") ? seen : `https://${seen}`).origin : "";
}

const old = args.includes("--no-build") || process.env.npm_config_build === "";
const site = address();
if (what === "remove") {
  // Wrangler asks before it deletes anything.
  if (wrangler(["delete"]).status !== 0) stop("Nothing was removed.");
} else if (what !== "publish") {
  if (!old) build(site);
  if (what === "try") wrangler(["dev", "--port", args.find((a) => a.startsWith("--port="))?.slice(7) ?? "8787", "--ip", "127.0.0.1", "--show-interactive-dev-session=false"]);
} else {
  if (/not authenticated|not logged in/i.test(((r) => r.stdout + r.stderr)(wrangler(["whoami"], {}, true)))) {
    console.log("Your browser opens now. Sign in to Cloudflare there and allow Wrangler, which is Cloudflare's own publishing tool.\n");
    if (wrangler(["login"]).status !== 0) stop("Signing in did not work. Nothing was published.");
  }
  if (!old) build(site);
  const got = send();
  if (got) writeFileSync(SAVED, got);
  if (!site && got) {
    console.log(`\nYour address is ${got}. Search engines and link previews need it inside the pages, so everything is built once more.\n`);
    build(got);
    send();
  }
  const live = site || got;
  console.log(`\nChitro is online: ${live}\n\nNext: show it to Google at https://search.google.com/search-console, with the sitemap ${live}/sitemap.xml\n`);
}
