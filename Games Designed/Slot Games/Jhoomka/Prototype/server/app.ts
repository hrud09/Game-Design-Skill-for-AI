import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ForceKind, SessionView } from '../shared/types.ts';
import { BETS, DEFAULT_BET, game } from './config.ts';
import { GameError, type GameService } from './service.ts';

const uuid = { type: 'string', pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$' };
const body = (required: string[], properties: object) => ({ schema: { body: { type: 'object', required, properties, additionalProperties: false } } });

export async function buildApp(svc: GameService, devTools: boolean) {
  const app = Fastify({ bodyLimit: 4096 });
  app.setErrorHandler((e: Error & { validation?: unknown; statusCode?: number }, _q, res) => {
    if (e instanceof GameError) return res.code(e.status).send({ code: e.code, message: e.message });
    if (e.validation || (e.statusCode && e.statusCode < 500)) return res.code(400).send({ code: 'bad_request', message: 'That request was not valid.' });
    console.error(e);
    return res.code(500).send({ code: 'server_error', message: 'Jhoomka is temporarily unavailable. Please try again.' });
  });
  const token = (h?: string) => (h?.startsWith('Bearer ') ? h.slice(7) : undefined);
  const auth = async (h?: string) => {
    const p = await svc.playerFor(token(h));
    if (!p) throw new GameError(401, 'no_session', 'Your session has expired. Please reload.');
    return p;
  };
  const needDev = () => { if (!devTools) throw new GameError(404, 'not_found', 'Not found.'); };

  app.post('/api/session', async (q): Promise<SessionView> => {
    let t = token(q.headers.authorization), id = await svc.playerFor(t);
    if (!id) ({ id, token: t } = await svc.createPlayer());
    return { token: t!, balance: await svc.balance(id), config: game, bets: BETS, defaultBet: DEFAULT_BET, devTools, pending: await svc.pending(id) };
  });
  app.post<{ Body: { requestId: string; bet: number; force?: ForceKind } }>('/api/spin',
    body(['requestId', 'bet'], { requestId: uuid, bet: { type: 'integer', enum: BETS }, force: { type: 'string', enum: ['bonus', 'big'] } }),
    async q => { if (q.body.force) needDev(); return svc.spin(await auth(q.headers.authorization), q.body.requestId, q.body.bet, q.body.force); });
  app.post<{ Body: { roundId: string; path: number } }>('/api/bonus',
    body(['roundId', 'path'], { roundId: uuid, path: { type: 'integer', minimum: 0, maximum: game.free_spin_paths.length - 1 } }),
    async q => svc.choose(await auth(q.headers.authorization), q.body.roundId, q.body.path));
  app.post('/api/rescue', async q => svc.rescue(await auth(q.headers.authorization), BETS[0]));
  app.post('/api/test-coins', async q => { needDev(); return svc.testCoins(await auth(q.headers.authorization), 100_000); });

  const dist = fileURLToPath(new URL('../client/dist', import.meta.url));
  if (existsSync(dist)) await app.register(fastifyStatic, { root: dist });
  return app;
}
