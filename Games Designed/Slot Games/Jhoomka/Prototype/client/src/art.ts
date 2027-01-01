import { gsap } from 'gsap';
import { Assets, Texture } from 'pixi.js';
import { loadSheetIndex, symbolPath } from './sheets.ts';
import type { GameConfig } from '../../shared/types.ts';

/** Bombay Pop Premium B colour palette. */
export const C = {
  navy: 0x070a2e,
  navyMid: 0x0c1147,
  navyStripe: 0x10185c,
  purple: 0x1b0b42,
  night: 0x0a0d38,
  gold: 0xffc933,
  deepGold: 0xc97b12,
  magenta: 0xf01e84,
  hotPink: 0xff3b9a,
  cyan: 0x18c4d8,
  teal: 0x12b5b0,
  chrome: 0xdce6ff,
  cream: 0xfff4dc,
  orange: 0xff8a2b,
};

export const FONT = '"Baloo 2", system-ui, sans-serif';
export const PEOPLE = ['HER', 'FLO', 'CUR', 'FAT', 'MOT'];
const COMMON = ['calm', 'glance', 'think', 'wink', 'happy', 'laugh', 'smug', 'yes', 'cool', 'grump', 'wow', 'sad', 'rest'] as const;
export type Pose = (typeof COMMON)[number];
export const tex: Record<string, Texture> = {};

function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  return Texture.from(el);
}

/**
 * Loads all 15 approved Bombay Pop Premium B master symbols and their motion-blur variants
 * directly from /anim/ (avoiding redundant legacy /art/ downloads).
 */
export async function loadArt(cfg: GameConfig, progress: (p: number) => void) {
  await loadSheetIndex();
  const syms = [...cfg.paySymbols, 'WILD', 'SCAT'];
  const jobs: { key: string; url: string }[] = [
    ...syms.map(s => ({ key: s, url: symbolPath(s, false) })),
    ...syms.map(s => ({ key: `${s}-blur`, url: symbolPath(s, true) })),
  ];
  let done = 0;
  await Promise.all(
    jobs.map(async ({ key, url }) => {
      try {
        tex[key] = await Assets.load<Texture>(url);
      } catch {
        // Fallback to legacy art only if an approved asset fails to load
        tex[key] = await Assets.load<Texture>(`/art/${key}.webp`);
      }
      progress(++done / jobs.length);
    }),
  );

  // Map character poses to their approved Bombay Pop master by default for visual consistency
  for (const p of PEOPLE) {
    for (const pose of COMMON) {
      tex[`${p}-${pose}`] = tex[p];
    }
  }

  tex.glow = paint(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#ffffff88');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  tex.spark = paint(64, 64, c => {
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = i % 2 ? 6 : 31;
      c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    c.fill();
  });
  tex.petal = paint(40, 40, c => {
    c.fillStyle = '#e8213c';
    c.beginPath();
    c.moveTo(20, 2);
    c.bezierCurveTo(42, 8, 38, 34, 20, 38);
    c.bezierCurveTo(2, 34, -2, 8, 20, 2);
    c.fill();
    c.fillStyle = '#ff6b78';
    c.beginPath();
    c.ellipse(15, 15, 5, 9, 0.5, 0, 7);
    c.fill();
  });
  tex.coin = paint(72, 72, c => {
    const disc = (r: number, f: string, y = 36) => { c.fillStyle = f; c.beginPath(); c.arc(36, y, r, 0, 7); c.fill(); };
    disc(33, '#7a4300', 38);
    disc(32, '#ffb81f', 35);
    disc(25, '#d98500', 35);
    disc(23, '#ffd351', 36);
    c.fillStyle = '#b86a00';
    c.font = '800 34px "Baloo 2"';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('J', 36, 39);
    c.strokeStyle = '#fff3b8';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(36, 35, 28, 3.5, 4.6);
    c.stroke();
  });
  tex.shade = paint(8, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#04061ee6');
    g.addColorStop(0.18, '#04061e00');
    g.addColorStop(0.82, '#04061e00');
    g.addColorStop(1, '#04061ee6');
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 256);
  });
  tex.column = paint(64, 8, c => {
    const g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#ffffffaa');
    g.addColorStop(0.5, '#ffffff22');
    g.addColorStop(1, '#ffffffaa');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 8);
  });
}

/** Stops all animation of these objects. */
export function still(things: object[]) {
  for (const x of things) gsap.killTweensOf(x);
}
