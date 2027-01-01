import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
/** Starts a real PostgreSQL from npm, for development and tests only. Data stays in `dir`. */
export async function localPostgres(dir: string, port: number) {
  const url = `postgresql://jhoomka:local-dev-only@127.0.0.1:${port}/jhoomka`;
  const alive = async () => { const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 1500 }); try { await c.connect(); return true; } catch { return false; } finally { await c.end().catch(() => {}); } };
  if (await alive()) return { url, stop: async () => {} };
  const db = new EmbeddedPostgres({ databaseDir: dir, user: 'jhoomka', password: 'local-dev-only', port, persistent: true, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {} });
  if (!existsSync(join(dir, 'PG_VERSION'))) await db.initialise();
  await db.start();
  await db.createDatabase('jhoomka').catch(() => {}); // already there on later runs
  if (!(await alive())) throw new Error('Local PostgreSQL did not start');
  return { url, stop: () => db.stop() };
}
