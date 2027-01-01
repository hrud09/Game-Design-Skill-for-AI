import pg from 'pg';
import { buildApp } from './app.ts';
import { memoryCache, redisCache } from './cache.ts';
import { game } from './config.ts';
import { GameService } from './service.ts';

export async function startServer() {
  const { DATABASE_URL, REDIS_URL, API_PORT = '3001', HOST = '127.0.0.1', DEV_TOOLS, NODE_ENV } = process.env;
  if (!DATABASE_URL) throw new Error('DATABASE_URL is not set. Use "npm run dev", or see README.md.');
  if (!REDIS_URL && NODE_ENV === 'production') throw new Error('REDIS_URL is required in production.');
  const cache = REDIS_URL ? await redisCache(REDIS_URL) : memoryCache();
  const db = new pg.Pool({ connectionString: DATABASE_URL, max: 10 });
  db.on('error', e => console.error('[postgres]', e.message));
  const svc = new GameService(db, cache, game);
  await svc.migrate();
  const app = await buildApp(svc, DEV_TOOLS === '1');
  await app.listen({ port: Number(API_PORT), host: HOST });
  console.log(`API on http://${HOST}:${API_PORT} | PostgreSQL | sessions and locks: ${cache.kind}`);
  return async () => { await app.close(); await db.end(); await cache.close(); };
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('server/main.ts')) await startServer();
