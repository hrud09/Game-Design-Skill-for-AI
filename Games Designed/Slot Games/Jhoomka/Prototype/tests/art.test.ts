import sharp from 'sharp';
import { expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { JOBS } from '../scripts/art/jobs.ts';
import { inspectSheet, palette, read, type Img } from '../scripts/art/sheet.ts';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), C = 260;
/** A square of colour per cell, moving up and down. */
async function fake(o: { color?: string; move?: number; empty?: number; wide?: number } = {}): Promise<Img> {
  const shapes = Array.from({ length: 16 }, (_, n) => n === o.empty ? '' : `<rect x="${(n % 4) * C + 65}" y="${(n >> 2) * C + 50}" width="${o.wide ?? 130}" height="170" fill="${o.color ?? '#c33'}"/><circle cx="${(n % 4) * C + 130}" cy="${(n >> 2) * C + 130 + (o.move ?? 40) * Math.sin((n / 16) * 6.283)}" r="38" fill="#26a"/>`).join('');
  return read(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${C * 4}" height="${C * 4}">${shapes}</svg>`)).png().toBuffer());
}
const job = { calm: true, loop: true, blank: [] as number[], state: 'A01', sym: 'X' };
test('a good sheet passes and gives 16 frames', async () => { const r = await inspectSheet(await fake(), job, palette(await fake())); expect(r.problems).toEqual([]); expect(r.frames).toHaveLength(16); });
test('a still sheet, an empty frame, a wrong colour and a spill over the cell edge are rejected', async () => {
  const good = palette(await fake()), first = async (img: Img) => (await inspectSheet(img, job, good)).problems.join(' ');
  expect(await first(await fake({ move: 0 }))).toContain('almost identical'); expect(await first(await fake({ empty: 5 }))).toContain('Frames 6 are empty');
  expect(await first(await fake({ color: '#2b2' }))).toContain('do not match'); expect(await first(await fake({ wide: 240 }))).toContain('cell edge');
});
test('every job has its own file, its references exist, and blocked work is left out', () => {
  expect(new Set(JOBS.map(j => j.file)).size).toBe(JOBS.length); expect(JOBS.some(j => j.state === 'A15')).toBe(false);
  for (const f of new Set(JOBS.flatMap(j => j.refs).filter(f => !f.startsWith('Art/')))) expect(existsSync(join(ROOT, f)), f).toBe(true);
});
