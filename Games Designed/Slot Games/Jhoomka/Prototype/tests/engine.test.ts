import { expect, test } from 'vitest';
import { evaluate, playBonus, spin } from '../shared/engine.ts';
import { game } from '../server/config.ts';
const fill = (rows: string[]) => Array.from({ length: 6 }, (_, r) => rows.map(x => x.split(' ')[r]));
const prng = (a: number) => (n: number) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
const blank = 'HER CUR FAT MOT CAR PHO', other = 'FLO ROS A K Q J';

test('three in a row pays once, on the middle line only', () => {
  const r = evaluate(game, fill([blank, other, 'CAS CAS CAS A K Q', blank, other]), 250);
  expect(r.wins).toEqual([{ line: 0, symbol: 'CAS', count: 3, amount: 35 * 10 }]);
});
test('wild extends a win and the multiplier applies', () => {
  const r = evaluate(game, fill([blank, other, 'CAS WILD CAS WILD WILD CAS', blank, other]), 250, 3);
  expect(r.wins.find(w => w.line === 0)).toMatchObject({ count: 6, amount: 800 * 10 * 3 });
});
test('a gap stops the run', () => {
  expect(evaluate(game, fill([blank, other, 'CAS CAS A CAS CAS CAS', blank, other]), 250).win).toBe(0);
});
test('scatters pay on the total bet from any row', () => {
  const r = evaluate(game, fill(['SCAT CUR FAT MOT CAR PHO', 'FLO ROS SCAT K Q J', blank, 'HER CUR FAT MOT SCAT PHO', other]), 250);
  expect(r).toMatchObject({ scatters: 3, scatterWin: 500 });
});
test('bonus total is capped', () => {
  const tiny = { ...game, max_win_x_total_bet: 1 }, b = playBonus(tiny, 0, 250, 100, prng(1));
  expect(b.win).toBeLessThanOrEqual(150);
});
test('this engine returns 96% like the approved maths', () => {
  const rng = prng(7), n = 3_000_000; let won = 0, sq = 0;
  for (let i = 0; i < n; i++) {
    const s = spin(game, game.strips_base, 25, rng); let w = s.win;
    if (s.scatters >= 3) w += playBonus(game, i % 3, 25, s.win, rng).win;
    w /= 25; won += w; sq += w * w;
  }
  const rtp = won / n, se = Math.sqrt((sq / n - rtp * rtp) / n);
  console.log(`RTP ${(rtp * 100).toFixed(2)}% +/- ${(se * 196).toFixed(2)}`);
  expect(Math.abs(rtp - 0.96)).toBeLessThan(3 * se);
});
