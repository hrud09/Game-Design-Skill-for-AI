import { readFileSync } from 'node:fs';
import type { GameConfig } from '../shared/types.ts';
// The approved maths is the only source of game rules.
export const game: GameConfig = JSON.parse(readFileSync(new URL('../../Math/config.json', import.meta.url), 'utf8'));
export const BETS = [25, 50, 125, 250, 500, 1250, 2500, 5000, 12500, 25000];
export const DEFAULT_BET = 250;
export const WELCOME_COINS = 100_000;
export const RESCUE_COINS = 5_000;
export const RESCUE_EVERY_MS = 4 * 3600_000;
