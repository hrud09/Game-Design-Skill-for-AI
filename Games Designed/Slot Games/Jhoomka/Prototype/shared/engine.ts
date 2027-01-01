import type { BonusResult, FreeSpin, GameConfig, LineWin, SpinResult, Sym } from './types.ts';
/** Returns a whole number from 0 up to (not including) n. */
export type Rng = (n: number) => number;
export const ROWS = 5;

export function gridAt(strips: Sym[][], stops: number[]): Sym[][] {
  return strips.map((s, r) => Array.from({ length: ROWS }, (_, y) => s[(stops[r] + y) % s.length]));
}

export function evaluate(cfg: GameConfig, grid: Sym[][], bet: number, multiplier = 1): Omit<SpinResult, 'stops'> {
  const lineBet = bet / cfg.paylines.length;
  if (!Number.isInteger(lineBet)) throw new Error('Bet must divide evenly across the paylines');
  const wins: LineWin[] = [];
  cfg.paylines.forEach((path, line) => {
    const symbol = grid[0][path[0] - 1], pays = cfg.paytable_x_line_bet[symbol];
    if (!pays) return;
    let count = 1;
    while (count < path.length) {
      const s = grid[count][path[count] - 1];
      if (s !== symbol && s !== 'WILD') break;
      count++;
    }
    if (count >= 3) wins.push({ line, symbol, count, amount: pays[count - 3] * lineBet * multiplier });
  });
  const scatters = grid.flat().filter(s => s === 'SCAT').length;
  const scatterWin = (cfg.scatter_pays_x_total_bet[scatters] ?? 0) * bet * multiplier;
  return { grid, wins, scatters, scatterWin, win: wins.reduce((t, w) => t + w.amount, scatterWin) };
}

export function spin(cfg: GameConfig, strips: Sym[][], bet: number, rng: Rng, multiplier = 1): SpinResult {
  const stops = strips.map(s => rng(s.length));
  return { stops, ...evaluate(cfg, gridAt(strips, stops), bet, multiplier) };
}

export function playBonus(cfg: GameConfig, path: number, bet: number, baseWin: number, rng: Rng): BonusResult {
  const p = cfg.free_spin_paths[path];
  if (!p) throw new Error('Unknown free-spin choice');
  const spins: FreeSpin[] = [];
  let left = p.spins, raw = 0;
  while (left-- > 0) {
    const s = spin(cfg, cfg.strips_free, bet, rng, p.multiplier), extraSpins = s.scatters >= 3 ? cfg.retrigger_spins : 0;
    left += extraSpins; raw += s.win;
    spins.push({ ...s, extraSpins });
  }
  const room = Math.max(0, cfg.max_win_x_total_bet * bet - baseWin), win = Math.min(raw, room);
  return { path, multiplier: p.multiplier, spins, win, capped: win < raw };
}
