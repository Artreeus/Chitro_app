/**
 * Counts requests per visitor, in memory. Each visitor and rule costs one number: the moment their
 * allowance will be full again (the "GCRA" method). Requests may come in a burst, but over time
 * never faster than the rule says.
 */
export interface Rule {
  /** Requests allowed within the window. */
  limit: number;
  /** Seconds. */
  window: number;
}
export interface Verdict {
  ok: boolean;
  limit: number;
  left: number;
  /** Seconds until one more request is allowed. Zero when it is allowed now. */
  wait: number;
}

/** A flood from many addresses must not be able to fill the memory. */
const MAX_KEYS = 50_000;
/** Forgotten in one go when it is full. One at a time would be slow: a map steps over all it has lost to find its oldest. */
const DROP = 5_000;

export class Limiter {
  private full = new Map<string, number>();
  private swept = 0;

  /** Asks for one request. `spend: false` only looks. */
  take(key: string, rule: Rule, now = Date.now(), spend = true): Verdict {
    this.sweep(now);
    const span = rule.window * 1000;
    const step = span / rule.limit;
    const next = Math.max(this.full.get(key) ?? 0, now) + step;
    const over = next - now - span;
    // Half a millisecond of slack absorbs rounding.
    if (over > 0.5) return { ok: false, limit: rule.limit, left: 0, wait: Math.ceil(over / 1000) };
    if (spend) {
      // Written anew, so the oldest entries stay first in the map.
      this.full.delete(key);
      this.full.set(key, next);
    }
    return { ok: true, limit: rule.limit, left: Math.floor((span - (next - now)) / step + 0.001), wait: 0 };
  }

  private sweep(now: number): void {
    if (this.full.size > MAX_KEYS) {
      let extra = this.full.size - MAX_KEYS + DROP;
      for (const k of this.full.keys()) {
        if (extra-- <= 0) break;
        this.full.delete(k);
      }
    }
    if (now - this.swept < 30_000) return;
    this.swept = now;
    for (const [k, at] of this.full) if (at <= now) this.full.delete(k);
  }

  get size(): number {
    return this.full.size;
  }
}

/** Visitors who keep pushing are shut out for a while, and longer each time. */
export class Bans {
  private list = new Map<string, { until: number; times: number }>();
  private strikes = new Limiter();

  /** Seconds left, or zero. */
  left(who: string, now = Date.now()): number {
    const b = this.list.get(who);
    return b && b.until > now ? Math.ceil((b.until - now) / 1000) : 0;
  }

  /** Returns the length of a new ban in seconds, or zero. */
  strike(who: string, weight = 1, now = Date.now()): number {
    let out = false;
    for (let i = 0; i < weight; i++) out = !this.strikes.take(who, { limit: 20, window: 600 }, now).ok || out;
    if (!out || this.left(who, now)) return 0;
    if (this.list.size > 20_000) for (const [k, b] of this.list) if (b.until < now) this.list.delete(k);
    if (this.list.size > 20_000) this.list.delete(this.list.keys().next().value!);
    const times = (this.list.get(who)?.times ?? 0) + 1;
    const seconds = Math.min(86_400, 600 * 2 ** (times - 1));
    this.list.set(who, { until: now + seconds * 1000, times });
    return seconds;
  }
}

/** Slow requests in progress, so nobody can hold every line at once. */
export class Gate {
  private open = new Map<string, number>();
  private total = 0;
  constructor(
    private each: number,
    private all: number,
  ) {}

  enter(who: string): (() => void) | null {
    const mine = this.open.get(who) ?? 0;
    if (mine >= this.each || this.total >= this.all) return null;
    this.open.set(who, mine + 1);
    this.total++;
    let left = false;
    return () => {
      if (left) return;
      left = true;
      this.total--;
      const n = (this.open.get(who) ?? 1) - 1;
      if (n > 0) this.open.set(who, n);
      else this.open.delete(who);
    };
  }
}
