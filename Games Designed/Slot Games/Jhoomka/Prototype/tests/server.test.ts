import { afterAll, beforeAll, expect, test } from 'vitest';
import pg from 'pg';
import { createServer, type Server } from 'node:net';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localPostgres } from '../scripts/local-postgres.ts';
import { buildApp } from '../server/app.ts';
import { memoryCache, redisCache, type Cache } from '../server/cache.ts';
import { game } from '../server/config.ts';
import { GameService } from '../server/service.ts';

const dir = mkdtempSync(join(tmpdir(), 'jhoomka-pg-'));
let pgsrv: Awaited<ReturnType<typeof localPostgres>>, db: pg.Pool, app: Awaited<ReturnType<typeof buildApp>>, prod: typeof app, cache: Cache;
beforeAll(async () => {
  // A free port each run, so a leftover process can never block the tests.
  const port = await new Promise<number>(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => ok(port)); }); });
  pgsrv = await localPostgres(dir, port); db = new pg.Pool({ connectionString: pgsrv.url }); cache = memoryCache();
  const svc = new GameService(db, cache, game); await svc.migrate(); await svc.migrate();
  app = await buildApp(svc, true); prod = await buildApp(svc, false);
});
afterAll(async () => { await app.close(); await prod.close(); await db.end(); await pgsrv.stop(); rmSync(dir, { recursive: true, force: true }); });

const post = (url: string, token?: string, payload?: object, a = app) => a.inject({ method: 'POST', url, payload, headers: token ? { authorization: 'Bearer ' + token } : {} });
const join_ = async () => (await post('/api/session')).json() as { token: string; balance: number };
const ledgerMatches = async () => {
  const { rows } = await db.query('SELECT p.id FROM players p JOIN ledger l ON l.player_id = p.id GROUP BY p.id HAVING sum(l.amount) <> p.balance');
  expect(rows).toEqual([]);
};

test('new player gets coins and can return with the same token', async () => {
  const a = await join_(); expect(a.balance).toBe(100_000);
  const b = (await post('/api/session', a.token)).json(); expect(b.token).toBe(a.token);
});
test('the same request id is charged once, even when sent at the same moment', async () => {
  const { token } = await join_(), requestId = randomUUID();
  const all = await Promise.all(Array.from({ length: 8 }, () => post('/api/spin', token, { requestId, bet: 250 })));
  expect(all.every(r => [200, 429].includes(r.statusCode))).toBe(true);
  const ok = all.filter(r => r.statusCode === 200).map(r => r.json()), again = (await post('/api/spin', token, { requestId, bet: 250 })).json();
  for (const r of ok) expect(r.roundId).toBe(again.roundId);
  expect(again.balance).toBe(100_000 - 250 + again.base.win);
  await ledgerMatches();
});
test('database alone also prevents double charging if the lock is missing', async () => {
  const noLock: Cache = { ...memoryCache(), lock: async () => async () => {} }, svc = new GameService(db, noLock, game), { id } = await svc.createPlayer(), req = randomUUID();
  const all = await Promise.all(Array.from({ length: 6 }, () => svc.spin(id, req, 250)));
  expect(new Set(all.map(r => r.roundId)).size).toBe(1);
  await ledgerMatches();
});
test('bonus: blocks spins, survives reload, pays once', async () => {
  const { token } = await join_();
  const r = (await post('/api/spin', token, { requestId: randomUUID(), bet: 250, force: 'bonus' })).json();
  expect(r.status).toBe('awaiting_choice');
  expect((await post('/api/spin', token, { requestId: randomUUID(), bet: 250 })).statusCode).toBe(409);
  expect((await post('/api/session', token)).json().pending.roundId).toBe(r.roundId);
  const one = (await post('/api/bonus', token, { roundId: r.roundId, path: 1 })).json(), two = (await post('/api/bonus', token, { roundId: r.roundId, path: 2 })).json();
  expect(one.bonus.path).toBe(1); expect(two.bonus).toEqual(one.bonus); expect(two.balance).toBe(one.balance);
  expect(one.balance).toBe(r.balance + one.bonus.win);
  const thief = await join_(); expect((await post('/api/bonus', thief.token, { roundId: r.roundId, path: 0 })).statusCode).toBe(404);
  await ledgerMatches();
});
test('bad bets, missing sessions and test tools in production are refused', async () => {
  const { token } = await join_();
  for (const bet of [0, -250, 26, 1e9]) expect((await post('/api/spin', token, { requestId: randomUUID(), bet })).statusCode).toBe(400);
  expect((await post('/api/spin', 'nope', { requestId: randomUUID(), bet: 250 })).statusCode).toBe(401);
  expect((await post('/api/spin', token, { requestId: randomUUID(), bet: 250, force: 'bonus' }, prod)).statusCode).toBe(404);
  expect((await post('/api/test-coins', token, undefined, prod)).statusCode).toBe(404);
});
test('running out: bet refused, then one rescue gift', async () => {
  const { token } = await join_();
  await db.query(`WITH p AS (SELECT player_id FROM ledger ORDER BY id DESC LIMIT 1), u AS (UPDATE players SET balance = 10 WHERE id = (SELECT player_id FROM p)) INSERT INTO ledger (player_id, kind, amount, balance_after) SELECT player_id, 'bet', -99990, 10 FROM p`);
  expect((await post('/api/spin', token, { requestId: randomUUID(), bet: 25 })).statusCode).toBe(402);
  expect((await post('/api/rescue', token)).json().balance).toBe(5010);
  expect((await post('/api/rescue', token)).statusCode).toBe(409);
  await ledgerMatches();
});

// Speaks just enough of the Redis protocol to check the real ioredis client code path.
function fakeRedis(): Promise<{ srv: Server; url: string }> {
  const m = new Map<string, { v: string; until: number }>(), live = (k: string) => { const e = m.get(k); if (e && e.until > Date.now()) return e.v; m.delete(k); return null; };
  const bulk = (v: string | null) => (v === null ? '$-1\r\n' : `$${v.length}\r\n${v}\r\n`);
  const srv = createServer(s => s.on('data', d => {
    const t = d.toString().split('\r\n'); let i = 0;
    while (t[i]?.startsWith('*')) {
      const n = +t[i++].slice(1), a: string[] = []; for (let k = 0; k < n; k++) { i++; a.push(t[i++]); }
      const c = a[0].toLowerCase();
      if (c === 'get') s.write(bulk(live(a[1])));
      else if (c === 'set') { if (a.some(x => x.toUpperCase() === 'NX') && live(a[1]) !== null) s.write('$-1\r\n'); else { m.set(a[1], { v: a[2], until: Date.now() + +a[4] }); s.write('+OK\r\n'); } }
      else if (c === 'eval') { const hit = live(a[3]) === a[4]; if (hit) m.delete(a[3]); s.write(`:${+hit}\r\n`); }
      else if (c === 'info') s.write(bulk('redis_version:7.0.0')); else s.write('+OK\r\n');
    }
  }));
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, url: `redis://127.0.0.1:${(srv.address() as { port: number }).port}` })));
}
test('redis and memory locks behave the same', async () => {
  const { srv, url } = await fakeRedis();
  for (const c of [memoryCache(), await redisCache(url)]) {
    const a = await c.lock('x', 5000); expect(a).toBeTruthy(); expect(await c.lock('x', 5000)).toBeNull();
    await a!(); const b = await c.lock('x', 40); expect(b).toBeTruthy();
    await new Promise(r => setTimeout(r, 60)); const d = await c.lock('x', 5000); expect(d).toBeTruthy();
    await b!(); expect(await c.lock('x', 5000)).toBeNull(); // an expired owner cannot release someone else's lock
    await c.set('k', 'v', 5000); expect(await c.get('k')).toBe('v'); await c.close();
  }
  srv.close();
});
