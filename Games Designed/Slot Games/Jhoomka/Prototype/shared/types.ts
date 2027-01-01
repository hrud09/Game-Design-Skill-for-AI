export type Sym = string;
export interface GameConfig {
  version: string;
  symbols: Record<Sym, string>;
  paySymbols: Sym[];
  paytable_x_line_bet: Record<Sym, number[]>;
  scatter_pays_x_total_bet: Record<string, number>;
  paylines: number[][];
  free_spin_paths: { character: string; spins: number; multiplier: number }[];
  retrigger_spins: number;
  max_win_x_total_bet: number;
  strips_base: Sym[][];
  strips_free: Sym[][];
}
export interface LineWin { line: number; symbol: Sym; count: number; amount: number }
export interface SpinResult {
  stops: number[];
  /** grid[reel][row], row 0 at the top */
  grid: Sym[][];
  wins: LineWin[];
  scatters: number;
  scatterWin: number;
  win: number;
}
export interface FreeSpin extends SpinResult { extraSpins: number }
export interface BonusResult { path: number; multiplier: number; spins: FreeSpin[]; win: number; capped: boolean }
export interface RoundView {
  roundId: string;
  bet: number;
  base: SpinResult;
  status: 'complete' | 'awaiting_choice';
  bonus: BonusResult | null;
  balance: number;
}
export interface SessionView {
  token: string;
  balance: number;
  config: GameConfig;
  bets: number[];
  defaultBet: number;
  devTools: boolean;
  pending: RoundView | null;
}
export type ForceKind = 'bonus' | 'big';
