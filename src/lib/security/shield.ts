import { visitor, type Visitor } from "./address";
import { Bans, Gate, Limiter, type Rule, type Verdict } from "./limiter";

/**
 * The limits. A whole office or mobile network can share one address, so they are far above what
 * one person needs and far below what an attack needs.
 */
export const RULES = {
  page: [{ limit: 600, window: 60 }],
  status: [{ limit: 120, window: 60 }],
  verify: [{ limit: 12, window: 60 }, { limit: 60, window: 3600 }],
  llm: [{ limit: 30, window: 60 }, { limit: 400, window: 3600 }],
  transcribe: [{ limit: 120, window: 60 }, { limit: 1500, window: 3600 }],
  image: [{ limit: 20, window: 60 }, { limit: 200, window: 3600 }],
} satisfies Record<string, Rule[]>;
export type Kind = keyof typeof RULES;

/** All visitors together. A flood from thousands of addresses stops here. */
const EVERYONE: Rule = { limit: 900, window: 60 };
/** Wrong keys, so nobody can use this server to try out stolen ones. */
const WRONG_KEYS: Rule = { limit: 8, window: 600 };
/** AI requests a day for each visitor when the owner lends out the server's own key. */
const LENT: Rule = { limit: 40, window: 86_400 };

/** Addresses only scanners ask for. */
export const TRAP = /^\/(?:\.(?!well-known)|(?:[^/]+\/)*(?:wp-[a-z]+|xmlrpc|phpmyadmin|phpinfo|cgi-bin|vendor\/phpunit|actuator|server-status|boaform|_ignition|telescope)\b)|\.(?:php\d?|aspx?|jsp|cgi|env|sql|bak|ini|git)$/i;

interface State {
  limits: Limiter;
  bans: Bans;
  gate: Gate;
}
/** Pages and API routes are separate bundles, so what they share lives on the process. */
const shared = globalThis as typeof globalThis & { __chitroShield?: State };
const state = (): State => (shared.__chitroShield ??= { limits: new Limiter(), bans: new Bans(), gate: new Gate(6, 60) });

/** CHITRO_RATE_SCALE=2 doubles every limit, 0.5 halves it. */
const scale = () => {
  const n = Number(process.env.CHITRO_RATE_SCALE);
  return n > 0 && n <= 100 ? n : 1;
};
const sized = (r: Rule): Rule => ({ ...r, limit: Math.max(1, Math.round(r.limit * scale())) });
const blocked = () => (process.env.CHITRO_BLOCKED_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export type Answer = { ok: true; verdict: Verdict } | { ok: false; why: "banned" | "slow"; wait: number; limit: number };

function punish(v: Visitor, weight: number, why: string): void {
  // The owner on this very computer is slowed down but never shut out.
  if (v.local) return;
  const seconds = state().bans.strike(v.key, weight);
  if (seconds) console.warn(`[shield] ${v.key.replace(/\.\d+$/, ".x")} is shut out for ${Math.round(seconds / 60)} minutes (${why}).`);
}

/** Asks whether this visitor may make one more request of this kind. */
export function ask(h: Headers, kind: Kind): Answer {
  const v = visitor(h);
  const { limits, bans } = state();
  if (blocked().includes(v.key)) return { ok: false, why: "banned", wait: 86_400, limit: 0 };
  const out = bans.left(v.key);
  if (out) return { ok: false, why: "banned", wait: out, limit: 0 };
  let best: Verdict | null = null;
  for (const [i, r] of RULES[kind].entries()) {
    const got = limits.take(`${kind}${i}:${v.key}`, sized(r));
    if (!got.ok) {
      punish(v, 1, `too many ${kind} requests`);
      return { ok: false, why: "slow", wait: got.wait, limit: got.limit };
    }
    if (!best || got.left < best.left) best = got;
  }
  if (kind !== "page") {
    const all = limits.take("everyone", sized(EVERYONE));
    if (!all.ok) return { ok: false, why: "slow", wait: all.wait, limit: all.limit };
  }
  return { ok: true, verdict: best! };
}

export function trapped(h: Headers): void {
  punish(visitor(h), 7, "looking for weak spots");
}

/** True while this visitor may still try keys. Call with `wrong` after a key was refused. */
export function mayTryKeys(h: Headers, wrong = false): number {
  const v = visitor(h);
  return state().limits.take(`wrong:${v.key}`, WRONG_KEYS, Date.now(), wrong).wait;
}

/** Seconds to wait before this visitor may use the owner's key again. */
export const lend = (h: Headers): number => state().limits.take(`lent:${visitor(h).key}`, sized(LENT)).wait;

export const enter = (h: Headers) => state().gate.enter(visitor(h).key);
export const isLocal = (h: Headers) => visitor(h).local;
