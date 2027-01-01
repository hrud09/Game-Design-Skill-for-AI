import { expect, test } from 'vitest';
import { syncAssets } from '../scripts/art/sync.ts';

test('asset sync validates all 15 approved master symbols and 22 available animations with zero errors', async () => {
  const reg = await syncAssets(false);
  expect(reg.artDirection).toBe('Bombay Pop Premium B');
  expect(reg.summary.masters.done).toBe(15);
  expect(reg.summary.masters.planned).toBe(15);
  expect(reg.summary.trials.done).toBe(3);
  expect(reg.summary.trials.planned).toBe(3);
  expect(reg.summary.production.done).toBeGreaterThanOrEqual(19);
  expect(reg.summary.production.planned).toBe(86);
  expect(reg.validation.missingAssets).toEqual([]);
  expect(reg.validation.duplicateIds).toEqual([]);
  expect(reg.validation.dimensionWarnings).toEqual([]);
  expect(reg.validation.unapprovedSkipped).toEqual([]);

  for (const sym of reg.symbols) {
    expect(sym.available, `${sym.id} should be available`).toBe(true);
    expect(sym.width).toBe(288);
    expect(sym.height).toBe(288);
  }

  const availableAnims = reg.animations.filter(a => a.available);
  expect(availableAnims.length).toBe(reg.summary.trials.done + reg.summary.production.done);
  for (const a of availableAnims) {
    expect(a.frameCount).toBe(16);
    expect(a.columns).toBe(4);
    expect(a.rows).toBe(4);
    expect(a.frameWidth).toBe(256);
    expect(a.frameHeight).toBe(256);
    expect(a.fps).toBeGreaterThan(0);
    expect(a.durationMs).toBeGreaterThan(0);
    expect(a.rest).not.toBeNull();
  }
});

test('every planned animation has valid fallback chain and priority metadata', async () => {
  const reg = await syncAssets(false);
  const byId = new Map(reg.animations.map(a => [a.id, a]));
  for (const a of reg.animations) {
    expect(a.priority).toBeGreaterThan(0);
    if (a.fallbackAnimation) {
      expect(byId.has(a.fallbackAnimation), `${a.id} fallback ${a.fallbackAnimation} exists`).toBe(true);
    }
  }
  // Verify next unfinished sheet (FLO-A06) falls back cleanly to an available sheet (FLO-A05)
  const floA06 = byId.get('FLO-A06')!;
  expect(floA06.fallbackAnimation).toBe('FLO-A05');
  expect(byId.get('FLO-A05')!.available).toBe(true);
});
