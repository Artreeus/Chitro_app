import http, { type IncomingMessage, type ServerResponse } from "node:http";
import type { Socket } from "node:net";
import { HEADERS_OF_PROXIES, STAMP, inside, seal } from "./address";

/**
 * Next.js does not hand the real address of a visitor to the code of an app. This writes it on each
 * request before anything else sees it, and closes connections that only try to keep the server busy.
 */
const MAX_CONNECTIONS = 150;
const shared = globalThis as typeof globalThis & { __chitroWatching?: boolean };

export function watchConnections(): void {
  if (shared.__chitroWatching) return;
  shared.__chitroWatching = true;
  const open = new Map<string, number>();
  const known = new WeakSet<http.Server>();
  const emit = http.Server.prototype.emit;

  http.Server.prototype.emit = function (this: http.Server, event: string | symbol, ...args: unknown[]): boolean {
    if (event === "connection") {
      if (!known.has(this)) {
        known.add(this);
        // A visitor who sends a request one letter at a time is cut off.
        this.headersTimeout = 15_000;
        this.requestTimeout = 120_000;
        this.maxHeadersCount = 100;
      }
      const socket = args[0] as Socket;
      const ip = (socket.remoteAddress ?? "").replace(/^::ffff:/, "");
      // Behind a proxy, one address carries many visitors.
      if (ip && !inside(ip) && !process.env.CHITRO_PROXY) {
        const n = (open.get(ip) ?? 0) + 1;
        if (n > MAX_CONNECTIONS) {
          socket.destroy();
          return true;
        }
        open.set(ip, n);
        socket.once("close", () => {
          const left = (open.get(ip) ?? 1) - 1;
          if (left > 0) open.set(ip, left);
          else open.delete(ip);
        });
      }
    } else if (event === "request") {
      const req = args[0] as IncomingMessage;
      // Next.js cannot represent this method and would write a long error to the log each time.
      if (req.method === "TRACE") {
        (args[1] as ServerResponse).writeHead(405, { Allow: "GET, HEAD", Connection: "close" }).end();
        return true;
      }
      const way = HEADERS_OF_PROXIES.some((h) => req.headers[h] !== undefined) ? "proxied" : "direct";
      req.headers[STAMP] = `${seal()}|${(req.socket.remoteAddress ?? "").replace(/^::ffff:/, "")}|${way}`;
    }
    return Reflect.apply(emit, this, [event, ...args]) as boolean;
  } as typeof http.Server.prototype.emit;
}
