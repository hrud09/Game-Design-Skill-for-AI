import pg from 'pg';
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { playBonus, spin, type Rng } from '../shared/engine.ts';
import type { ForceKind, GameConfig, RoundView, SpinResult } from '../shared/types.ts';
import { RESCUE_COINS, RESCUE_EVERY_MS, WELCOME_COINS } from './config.ts';
import type { Cache } from './cache.ts';

export class GameError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const secure: Rng = n => randomInt(n);
interface RoundRow { id: string; bet: string; status: RoundView['status']; base: SpinResult; bonus: RoundView['bonus']; base_win: string; }
type Kind = 'welcome' | 'bet' | 'win' | 'bonus_win' | 'rescue' | 'test_coins';

export class GameService {
  constructor(private db: pg.Pool, private cache: Cache, private cfg: GameConfig, private rng: Rng = secure) {}

  migrate() { return this.db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')); }

  async createPlayer() {
    const id = randomUUID(), token = randomBytes(32).toString('base64url');
    await this.tx(async c => {
      await c.query('INSERT INTO players (id, token_hash, balance) VALUES ($1, $2, 0)', [id, hash(token)]);
      await this.move(c, id, null, 'welcome', WELCOME_COINS);
    });
    return { id, token };
  }

  async playerFor(token: string | undefined): Promise<string | null> {
    if (!token) return null;
    const key = 'session:' + hash(token), hit = await this.cache.get(key);
    if (hit) return hit;
    const { rows } = await this.db.query<{ id: string }>('SELECT id FROM players WHERE token_hash = $1', [hash(token)]);
    if (!rows[0]) return null;
    await this.cache.set(key, rows[0].id, 3600_000);
    return rows[0].id;
  }

  async balance(player: string) {
    const { rows } = await this.db.query<{ balance: string }>('SELECT balance FROM players WHERE id = $1', [player]);
    return Number(rows[0].balance);
  }

  async pending(player: string): Promise<RoundView | null> {
    const { rows } = await this.db.query<RoundRow>(`SELECT * FROM rounds WHERE player_id = $1 AND status = 'awaiting_choice'`, [player]);
    return rows[0] ? this.view(rows[0], await this.balance(player)) : null;
  }

  /** One accepted request id = one bet and one outcome, however often it is sent. */
  spin(player: string, requestId: string, bet: number, force?: ForceKind): Promise<RoundView> {
    return this.exclusive(player, async c => {
      const balance = await this.lockPlayer(c, player);
      const seen = await c.query<RoundRow>('SELECT * FROM rounds WHERE player_id = $1 AND request_id = $2', [player, requestId]);
      if (seen.rows[0]) return this.view(seen.rows[0], balance);
      const open = await c.query(`SELECT 1 FROM rounds WHERE player_id = $1 AND status = 'awaiting_choice'`, [player]);
      if (open.rowCount) throw new GameError(409, 'bonus_waiting', 'Choose your free spins first.');
      if (balance < bet) throw new GameError(402, 'not_enough_coins', 'Not enough coins for this bet. Choose a lower bet.');

      const base = this.draw(bet, force), id = randomUUID(), status = base.scatters >= 3 ? 'awaiting_choice' : 'complete';
      const capped = Math.min(base.win, this.cfg.max_win_x_total_bet * bet);
      const row: RoundRow = { id, bet: String(bet), status, base: { ...base, win: capped }, bonus: null, base_win: String(capped) };
      await c.query(
        'INSERT INTO rounds (id, player_id, request_id, config_version, bet, status, base, base_win, forced) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [id, player, requestId, this.cfg.version, bet, status, JSON.stringify(row.base), capped, force ?? null]);
      let after = await this.move(c, player, id, 'bet', -bet);
      if (capped) after = await this.move(c, player, id, 'win', capped);
      return this.view(row, after);
    });
  }

  choose(player: string, roundId: string, path: number): Promise<RoundView> {
    return this.exclusive(player, async c => {
      const balance = await this.lockPlayer(c, player);
      const { rows } = await c.query<RoundRow>('SELECT * FROM rounds WHERE id = $1 AND player_id = $2', [roundId, player]);
      const row = rows[0];
      if (!row) throw new GameError(404, 'no_round', 'That round was not found.');
      if (row.bonus) return this.view(row, balance);
      if (row.status !== 'awaiting_choice') throw new GameError(409, 'no_bonus', 'That round has no free spins.');
      const bonus = playBonus(this.cfg, path, Number(row.bet), Number(row.base_win), this.rng);
      await c.query(`UPDATE rounds SET status = 'complete', bonus = $2, bonus_win = $3 WHERE id = $1`, [roundId, JSON.stringify(bonus), bonus.win]);
      const after = bonus.win ? await this.move(c, player, roundId, 'bonus_win', bonus.win) : balance;
      return this.view({ ...row, status: 'complete', bonus }, after);
    });
  }

  rescue(player: string, minBet: number): Promise<{ balance: number }> {
    return this.exclusive(player, async c => {
      const balance = await this.lockPlayer(c, player);
      if (balance >= minBet) throw new GameError(409, 'not_needed', 'You still have enough coins to play.');
      const { rows } = await c.query<{ rescued_at: Date | null }>('SELECT rescued_at FROM players WHERE id = $1', [player]);
      const next = (rows[0].rescued_at?.getTime() ?? 0) + RESCUE_EVERY_MS, wait = next - Date.now();
      if (wait > 0) throw new GameError(429, 'too_soon', `Your next free coins are ready in ${Math.ceil(wait / 60_000)} minutes.`);
      await c.query('UPDATE players SET rescued_at = now() WHERE id = $1', [player]);
      return { balance: await this.move(c, player, null, 'rescue', RESCUE_COINS) };
    });
  }

  testCoins(player: string, amount: number): Promise<{ balance: number }> {
    return this.exclusive(player, async c => { await this.lockPlayer(c, player); return { balance: await this.move(c, player, null, 'test_coins', amount) }; });
  }

  /** Test tool: redraw until the outcome fits. Never reachable unless DEV_TOOLS=1. */
  private draw(bet: number, force?: ForceKind): SpinResult {
    for (let i = 0; ; i++) {
      const r = spin(this.cfg, this.cfg.strips_base, bet, this.rng);
      if (!force || i > 200_000 || (force === 'bonus' ? r.scatters >= 3 : r.win >= bet * 15 && r.scatters < 3)) return r;
    }
  }

  private async exclusive<T>(player: string, work: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const release = await this.cache.lock('lock:' + player, 10_000);
    if (!release) throw new GameError(429, 'busy', 'Your last request is still being processed.');
    try { return await this.tx(work); } finally { await release().catch(() => {}); }
  }
  private async tx<T>(work: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await this.db.connect();
    try { await c.query('BEGIN'); const r = await work(c); await c.query('COMMIT'); return r; }
    catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; }
    finally { c.release(); }
  }
  private async lockPlayer(c: pg.PoolClient, player: string) {
    const { rows } = await c.query<{ balance: string }>('SELECT balance FROM players WHERE id = $1 FOR UPDATE', [player]);
    if (!rows[0]) throw new GameError(401, 'no_session', 'Your session has expired. Please reload.');
    return Number(rows[0].balance);
  }
  private async move(c: pg.PoolClient, player: string, round: string | null, kind: Kind, amount: number) {
    const { rows } = await c.query<{ balance: string }>('UPDATE players SET balance = balance + $2 WHERE id = $1 RETURNING balance', [player, amount]);
    await c.query('INSERT INTO ledger (player_id, round_id, kind, amount, balance_after) VALUES ($1,$2,$3,$4,$5)', [player, round, kind, amount, rows[0].balance]);
    return Number(rows[0].balance);
  }
  private view(r: RoundRow, balance: number): RoundView {
    return { roundId: r.id, bet: Number(r.bet), base: r.base, status: r.status, bonus: r.bonus, balance };
  }
}
