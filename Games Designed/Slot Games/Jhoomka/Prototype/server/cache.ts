import { Redis } from 'ioredis';
import { randomUUID } from 'node:crypto';
/** Short-lived data only: session lookups and one-request-at-a-time locks. PostgreSQL stays the source of truth. */
export interface Cache {
  readonly kind: 'redis' | 'memory';
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlMs: number): Promise<void>;
  /** Returns a release function, or null if someone else holds the lock. */
  lock(key: string, ttlMs: number): Promise<(() => Promise<void>) | null>;
  close(): Promise<void>;
}
const RELEASE = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0`;

export async function redisCache(url: string): Promise<Cache> {
  const r = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 2, keyPrefix: 'jhoomka:' });
  r.on('error', e => console.error('[redis]', e.message));
  await r.connect();
  return {
    kind: 'redis',
    get: k => r.get(k),
    set: async (k, v, ttl) => { await r.set(k, v, 'PX', ttl); },
    lock: async (k, ttl) => {
      const me = randomUUID();
      if ((await r.set(k, me, 'PX', ttl, 'NX')) !== 'OK') return null;
      return async () => { await r.eval(RELEASE, 1, k, me); };
    },
    close: async () => { await r.quit(); },
  };
}

/** Development stand-in when REDIS_URL is not set. Works for one server process only. */
export function memoryCache(): Cache {
  const m = new Map<string, { v: string; until: number }>();
  const live = (k: string) => { const e = m.get(k); if (e && e.until > Date.now()) return e; m.delete(k); return null; };
  return {
    kind: 'memory',
    get: async k => live(k)?.v ?? null,
    set: async (k, v, ttl) => { m.set(k, { v, until: Date.now() + ttl }); },
    lock: async (k, ttl) => {
      if (live(k)) return null;
      const me = randomUUID(); m.set(k, { v: me, until: Date.now() + ttl });
      return async () => { if (m.get(k)?.v === me) m.delete(k); };
    },
    close: async () => m.clear(),
  };
}
