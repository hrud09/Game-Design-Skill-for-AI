import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
if (existsSync(at('../.env'))) process.loadEnvFile(at('../.env'));
process.env.DEV_TOOLS ??= '1';
let stopDb = async () => {};
if (!process.env.DATABASE_URL) {
  const { localPostgres } = await import('./local-postgres.ts');
  const db = await localPostgres(at('../.pgdata'), 54329);
  process.env.DATABASE_URL = db.url; stopDb = db.stop;
}
const { startServer } = await import('../server/main.ts');
const stopApi = await startServer();
const vite = await createServer({ configFile: at('../client/vite.config.ts'), root: at('../client') });
await vite.listen(); vite.printUrls();
let closing = false;
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, async () => { if (closing) return; closing = true; await vite.close(); await stopApi(); await stopDb(); process.exit(0); });
