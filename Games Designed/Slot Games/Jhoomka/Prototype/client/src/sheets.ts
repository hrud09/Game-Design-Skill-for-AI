import { gsap } from 'gsap';
import { Assets, Rectangle, Texture, type Sprite } from 'pixi.js';
import { tex } from './art.ts';
/** Frame-by-frame animation made by the art pipeline (npm run art:next). Anything missing falls back to the built-in motion. */
interface Info { ms: number; loop: boolean; rest: { x: number; y: number; w: number; h: number }; v: number }
interface Loaded { frames: Texture[]; base: Texture; url: string; used: number }
let index: { statics: string[]; sheets: Record<string, Info> } = { statics: [], sheets: {} };
const loaded = new Map<string, Loaded>(), loading = new Set<string>(), LIMIT = 30; // about 4 MB of graphics memory each
export const EMPTY = Texture.EMPTY;
/** Reads the list and swaps in any new master symbols. */
export async function loadSheetIndex() {
  try { const r = await fetch('/anim/index.json', { cache: 'no-cache' }); if (!r.ok || !r.headers.get('content-type')?.includes('json')) return; index = await r.json(); } catch { return; }
  await Promise.all(index.statics.flatMap(s => [s, s + '-blur']).map(async n => { try { tex[n] = await Assets.load<Texture>(`/anim/${n}.webp`); } catch { /* keep the old picture */ } }));
}
export const has = (id: string) => id in index.sheets;
function fetchSheet(id: string) {
  if (!has(id) || loaded.has(id) || loading.has(id)) return; loading.add(id); const url = `/anim/${id}.webp?v=${index.sheets[id].v}`;
  Assets.load<Texture>({ src: url, parser: 'loadTextures' }).then(base => { const c = base.width / 4; loaded.set(id, { base, url, used: performance.now(), frames: Array.from({ length: 16 }, (_, n) => new Texture({ source: base.source, frame: new Rectangle((n % 4) * c, (n >> 2) * c, c, c) })) }); trim(); }).catch(() => {}).finally(() => loading.delete(id));
}
/** Drops sheets nobody has shown for a while, so phones do not run out of memory. */
function trim() { const now = performance.now(), old = [...loaded].filter(([, l]) => now - l.used > 20_000).sort((a, b) => a[1].used - b[1].used); while (loaded.size > LIMIT && old.length) { const [id, l] = old.shift()!; loaded.delete(id); for (const f of l.frames) f.destroy(); void Assets.unload(l.url); } }
/** Loads the animations most likely to be needed next, one after another. */
export function preload(ids: string[]) { for (const id of ids.filter(has).slice(0, LIMIT - 6)) fetchSheet(id); }
/** True when the sheet can be shown now. If it exists but is not loaded, loading starts. */
export function ready(id: string) { if (loaded.has(id)) return true; fetchSheet(id); return false; }
export const info = (id: string) => index.sheets[id];
/** Shows one frame. `size` is how large the resting subject should be, `foot` pins it at the bottom instead of the centre. */
export function show(s: Sprite, id: string, frame: number, size: number, foot = false) {
  const l = loaded.get(id), i = index.sheets[id]; if (!l || s.destroyed) return; l.used = performance.now(); const t = l.frames[Math.max(0, Math.min(15, Math.floor(frame)))], { x, y, w, h } = i.rest;
  s.texture = t; s.anchor.set(x + w / 2, foot ? y + h : y + h / 2); s.scale.set(size / ((foot ? h : Math.max(w, h)) * t.width));
}
/** Plays a sheet on a sprite. Returns the animation so the caller can stop it. */
export function film(s: Sprite, id: string, size: number, o: { repeat?: number; delay?: number; then?: () => void } = {}) {
  const c = { f: 0 }; show(s, id, 0, size); return gsap.to(c, { f: 16, duration: index.sheets[id].ms / 1000, ease: 'none', delay: o.delay ?? 0, repeat: o.repeat ?? (index.sheets[id].loop ? -1 : 0), onUpdate: () => show(s, id, c.f, size), onComplete: o.then });
}
