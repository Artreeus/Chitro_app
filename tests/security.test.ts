import { EventEmitter } from "node:events";
import http from "node:http";
import { describe, expect, it } from "vitest";
import { STAMP, block, inside, seal, valid, visitor } from "@/lib/security/address";
import { watchConnections } from "@/lib/security/connection";
import { Bans, Gate, Limiter } from "@/lib/security/limiter";
import { TRAP, ask, mayTryKeys } from "@/lib/security/shield";

const from = (peer: string, more: Record<string, string> = {}, way = "direct") => new Headers({ [STAMP]: `${seal()}|${peer}|${way}`, ...more });

describe("connections", () => {
  class FakeSocket extends EventEmitter {
    gone = false;
    constructor(public remoteAddress: string) {
      super();
    }
    destroy() {
      this.gone = true;
    }
  }
  const arrive = (server: http.Server, ip: string, n: number) => Array.from({ length: n }, () => {
    const s = new FakeSocket(ip);
    server.emit("connection", s as never);
    return s;
  });
  it("holds at most 150 for one outside address, and frees the place of one that leaves", () => {
    watchConnections();
    const server = http.createServer();
    server.removeAllListeners("connection");
    const all = arrive(server, "::ffff:8.8.8.8", 400);
    expect(all.filter((s) => !s.gone)).toHaveLength(150);
    expect(arrive(server, "9.9.9.9", 1)[0].gone).toBe(false);
    all[0].emit("close");
    expect(arrive(server, "8.8.8.8", 2).map((s) => s.gone)).toEqual([false, true]);
    // A proxy on this machine carries many visitors.
    expect(arrive(server, "127.0.0.1", 400).some((s) => s.gone)).toBe(false);
  });
  it("refuses TRACE before Next.js sees it", () => {
    const server = http.createServer(() => {
      throw new Error("must not get here");
    });
    const res = { status: 0, writeHead(s: number) { this.status = s; return this; }, end() {} };
    server.emit("request", { method: "TRACE", headers: {}, socket: {} } as never, res as never);
    expect(res.status).toBe(405);
  });
});

describe("limiter", () => {
  it("allows a burst up to the limit, then asks to wait", () => {
    const l = new Limiter();
    const rule = { limit: 5, window: 10 };
    for (let i = 0; i < 5; i++) expect(l.take("a", rule, 1000).ok).toBe(true);
    const no = l.take("a", rule, 1000);
    expect(no).toMatchObject({ ok: false, left: 0, wait: 2 });
    expect(l.take("b", rule, 1000).ok).toBe(true);
  });
  it("gives requests back evenly, never more than the rule over time", () => {
    const l = new Limiter();
    const rule = { limit: 10, window: 10 };
    let passed = 0;
    for (let t = 0; t < 60_000; t += 50) if (l.take("a", rule, t).ok) passed++;
    expect(passed).toBeGreaterThanOrEqual(68);
    expect(passed).toBeLessThanOrEqual(70);
  });
  it("counts down what is left, and looking costs nothing", () => {
    const l = new Limiter();
    const rule = { limit: 3, window: 60 };
    expect([1, 2, 3].map(() => l.take("a", rule, 0).left)).toEqual([2, 1, 0]);
    for (let i = 0; i < 9; i++) l.take("b", rule, 0, false);
    expect(l.take("b", rule, 0).left).toBe(2);
  });
  it("does not grow without end during a flood from many addresses", () => {
    const l = new Limiter();
    for (let i = 0; i < 120_000; i++) l.take(`ip${i}`, { limit: 5, window: 600 }, 1);
    expect(l.size).toBeLessThan(50_010);
    l.take("late", { limit: 5, window: 600 }, 10_000_000);
    expect(l.size).toBe(1);
  });
});

describe("bans and places", () => {
  it("shuts out who keeps pushing, longer the second time", () => {
    const b = new Bans();
    let first = 0;
    for (let i = 0; i < 25 && !first; i++) first = b.strike("x", 1, 0);
    expect(first).toBe(600);
    expect(b.left("x", 1000)).toBe(599);
    expect(b.left("x", 601_000)).toBe(0);
    expect(b.strike("x", 25, 602_000)).toBe(1200);
    expect(b.left("y", 0)).toBe(0);
  });
  it("frees a place exactly once", () => {
    const g = new Gate(2, 3);
    const a = g.enter("a")!;
    expect(g.enter("a")).toBeTruthy();
    expect(g.enter("a")).toBeNull();
    expect(g.enter("b")).toBeTruthy();
    expect(g.enter("c")).toBeNull();
    a();
    a();
    expect(g.enter("c")).toBeTruthy();
    expect(g.enter("c")).toBeNull();
  });
});

describe("addresses", () => {
  it("reads the connection and ignores typed headers", () => {
    expect(visitor(from("203.0.113.9"), {})).toEqual({ key: "203.0.113.9", local: false });
    expect(visitor(from("127.0.0.1"), {})).toEqual({ key: "127.0.0.1", local: true });
    // A visitor from the open internet who claims to be someone else.
    expect(visitor(from("203.0.113.9", { "x-forwarded-for": "127.0.0.1" }, "proxied"), {})).toEqual({ key: "203.0.113.9", local: false });
    // A stamp without the secret is worth nothing.
    expect(visitor(new Headers({ [STAMP]: "guess|127.0.0.1|direct" }), {})).toEqual({ key: "unknown", local: false });
  });
  it("believes only the last entry a proxy on the same machine wrote", () => {
    const h = from("127.0.0.1", { "x-forwarded-for": "127.0.0.1, 1.2.3.4, 198.51.100.7" }, "proxied");
    expect(visitor(h, {})).toEqual({ key: "198.51.100.7", local: false });
    // Through a proxy nobody is "this computer", even without an address.
    expect(visitor(from("127.0.0.1", { via: "1.1 x" }, "proxied"), {}).local).toBe(false);
  });
  it("uses Cloudflare's header only when told so", () => {
    const h = from("172.68.1.1", { "cf-connecting-ip": "198.51.100.8" }, "proxied");
    expect(visitor(h, {}).key).toBe("172.68.1.1");
    expect(visitor(h, { CHITRO_PROXY: "cloudflare" }).key).toBe("198.51.100.8");
  });
  it("counts an IPv6 household as one visitor", () => {
    expect(block("2001:db8:1:2:aaaa::1")).toBe(block("2001:0db8:0001:0002:bbbb:cccc:0:9"));
    expect(block("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(block("2001:db8:1:3::1")).not.toBe(block("2001:db8:1:2::1"));
  });
  it("knows real addresses", () => {
    expect(["1.2.3.4", "::1", "fe80::1"].every(valid)).toBe(true);
    expect(["", "999.1.1.1", "abc", "<script>", "1.2.3"].some(valid)).toBe(false);
    expect(["10.0.0.1", "192.168.1.5", "172.20.0.2", "127.0.0.1", "fd00::1"].every(inside)).toBe(true);
    expect(["8.8.8.8", "172.32.0.1", "2001:db8::1"].some(inside)).toBe(false);
  });
});

describe("shield", () => {
  it("slows a flood, then shuts the address out, without touching others", () => {
    const h = from("203.0.113.50");
    let passed = 0;
    let last = ask(h, "llm");
    for (let i = 0; i < 100; i++) {
      if (last.ok) passed++;
      last = ask(h, "llm");
    }
    expect(passed).toBe(30);
    expect(last).toMatchObject({ ok: false, why: "banned" });
    expect(ask(h, "page").ok).toBe(false);
    expect(ask(from("203.0.113.51"), "llm").ok).toBe(true);
  });
  it("slows the owner's own computer but never shuts it out", () => {
    const h = from("127.0.0.1");
    for (let i = 0; i < 200; i++) ask(h, "image");
    expect(ask(h, "image")).toMatchObject({ ok: false, why: "slow" });
    expect(ask(h, "page").ok).toBe(true);
  });
  it("stops key guessing after eight wrong ones", () => {
    const h = from("203.0.113.60");
    for (let i = 0; i < 8; i++) {
      expect(mayTryKeys(h)).toBe(0);
      mayTryKeys(h, true);
    }
    expect(mayTryKeys(h)).toBeGreaterThan(0);
  });
  it("traps scanners and leaves real pages alone", () => {
    for (const p of ["/.env", "/.git/config", "/wp-login.php", "/blog/wp-admin/x", "/phpmyadmin", "/a.php", "/backup.sql", "/xmlrpc.php", "/cgi-bin/test"]) expect(TRAP.test(p), p).toBe(true);
    for (const p of ["/", "/studio/abc", "/templates", "/guide", "/bn", "/sitemap.xml", "/robots.txt", "/.well-known/security.txt", "/api/cloudflare/llm", "/manifest.webmanifest"]) expect(TRAP.test(p), p).toBe(false);
  });
});
