/**
 * Who is asking? Headers such as X-Forwarded-For can be typed by anyone, so the answer starts from
 * the network connection itself, which `connection.ts` writes on every request. Headers count only
 * when the connection comes from a proxy in front of this server.
 */
export const STAMP = "x-chitro-peer";
export const HEADERS_OF_PROXIES = ["x-forwarded-for", "x-real-ip", "forwarded", "via", "cf-connecting-ip"];

/** Known only inside this process, so a visitor cannot forge the stamp. */
const shared = globalThis as typeof globalThis & { __chitroSeal?: string };
export const seal = (): string => (shared.__chitroSeal ??= crypto.randomUUID());

export interface Visitor {
  /** The address to count by. IPv6 visitors own a whole block, so the block is what counts. */
  key: string;
  /** This same computer, with nothing in between. */
  local: boolean;
}

const plain = (ip: string) =>
  ip
    .trim()
    .toLowerCase()
    .replace(/^"|"$/g, "")
    .replace(/^::ffff:(?=\d+\.)/, "")
    .replace(/^\[(.+)\](:\d+)?$/, "$1")
    .replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1");
const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function valid(ip: string): boolean {
  const m = V4.exec(ip);
  return m ? m.slice(1).every((n) => Number(n) < 256) : /^[0-9a-f:]{2,39}$/.test(ip) && ip.includes(":");
}
export const loopback = (ip: string) => ip === "::1" || /^127\./.test(ip);
/** Addresses that cannot come from the open internet, so a proxy may live there. */
export const inside = (ip: string) => loopback(ip) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip) || /^(f[cd]|fe[89ab])/.test(ip);

/** The first four groups of an IPv6 address, or the whole IPv4 address. */
export function block(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  const all = ip.includes("::") ? [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/** True inside Cloudflare Workers, where only the site's own addresses arrive and Cloudflare writes the visitor's. */
export const onWorkers = () => globalThis.navigator?.userAgent === "Cloudflare-Workers";

export function visitor(h: Headers, env: Record<string, string | undefined> = process.env): Visitor {
  const pick = (name: string) => {
    const ip = plain(h.get(name) ?? "");
    return valid(ip) ? ip : "";
  };
  // The nearest proxy adds to the end of the list. Everything before that is only a claim.
  const last = () => {
    const ip = plain((h.get("x-forwarded-for") ?? "").split(",").at(-1) ?? "");
    return valid(ip) ? ip : "";
  };
  const [mark, peer = "", way] = (h.get(STAMP) ?? "").split("|");
  if (mark === seal() && valid(peer)) {
    if (env.CHITRO_PROXY === "cloudflare") return { key: block(pick("cf-connecting-ip") || peer), local: false };
    if (way === "direct") return { key: block(peer), local: loopback(peer) };
    if (inside(peer) || env.CHITRO_PROXY) return { key: block(last() || pick("x-real-ip") || peer), local: false };
    return { key: block(peer), local: false };
  }
  // Hosts without a connection of our own. These set the header themselves and drop the visitor's.
  if (env.VERCEL) return { key: block(pick("x-real-ip") || last() || "unknown"), local: false };
  if (onWorkers()) return { key: block(pick("cf-connecting-ip") || "unknown"), local: false };
  return { key: "unknown", local: false };
}
