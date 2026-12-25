// After a build (of the server, or of the files in the folder named): lists every built file, so the service worker can fetch them all for offline use.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] ?? ".next/static";
const name = "chitro-files.json";
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
const web = (from, base) => walk(from).map((f) => base + relative(from, f).replaceAll("\\", "/"));
const files = [...web(root, "/_next/static/").filter((f) => !f.endsWith(name) && !f.endsWith(".map")), ...web("public/player", "/player/"), ...web("public/icons", "/icons/"), "/manifest.webmanifest"];
writeFileSync(join(root, name), JSON.stringify(files));
const size = walk(root).reduce((n, f) => n + statSync(f).size, 0);
console.log(`Offline list: ${files.length} files, ${(size / 1048576).toFixed(1)} MB built`);
