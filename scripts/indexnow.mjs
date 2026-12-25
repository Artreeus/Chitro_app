/**
 * Tells Bing, Yandex, Naver and others that take part in IndexNow that the pages have changed, so
 * they come by within hours. Google does not take part: use Search Console for Google.
 * Run it by hand after putting a new version online:  npm run indexnow
 */
import { existsSync, readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";

if (!process.env.NEXT_PUBLIC_SITE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");
// `npm run host:publish` notes the address that Cloudflare gave.
const given = existsSync(".wrangler/site.txt") ? readFileSync(".wrangler/site.txt", "utf8").trim() : "";
const site = (process.env.NEXT_PUBLIC_SITE_URL || given).replace(/\/+$/, "");
if (!/^https:\/\//.test(site) || /localhost|127\.0\.0\.1/.test(site)) {
  console.error("Set NEXT_PUBLIC_SITE_URL in .env.local to the public https address of your site first.");
  process.exit(1);
}
const key = (await readdir("public")).find((f) => /^[a-f0-9]{32}\.txt$/.test(f))?.slice(0, 32);
if (!key) throw new Error("The key file is missing from public/.");
const proof = await fetch(`${site}/${key}.txt`).then((r) => (r.ok ? r.text() : "")).catch(() => "");
if (proof.trim() !== key) {
  console.error(`${site} does not show the key file yet. Put this version online first, then run this again.`);
  process.exit(1);
}
const map = await fetch(`${site}/sitemap.xml`).then((r) => r.text());
const urlList = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList }) });
console.log(r.ok ? `Sent ${urlList.length} addresses.` : `IndexNow answered ${r.status}. ${await r.text()}`);
process.exit(r.ok ? 0 : 1);
