import { gsap } from 'gsap';
import { Assets, Rectangle, Texture, type Sprite } from 'pixi.js';

/** Metadata for one 4x4 (16-frame) sprite animation sheet. */
export interface AnimationEntry {
  id: string;
  symbolId: string;
  animationId: string;
  phase: 2 | 3;
  assetPath: string;
  frameCount: number;
  columns: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  durationMs: number;
  loop: boolean;
  priority: number;
  interruptible: boolean;
  fallbackAnimation: string | null;
  available: boolean;
  version: number;
  rest: { x: number; y: number; w: number; h: number } | null;
}

export interface SymbolEntry {
  id: string;
  kind: 'character' | 'special' | 'object' | 'rank';
  staticPath: string;
  blurPath: string;
  available: boolean;
  version: number;
  width: number;
  height: number;
}

export interface AssetRegistry {
  version: number;
  generatedAt: string;
  artDirection: string;
  summary: {
    masters: { done: number; planned: number };
    trials: { done: number; planned: number };
    production: { done: number; planned: number };
    total: { done: number; planned: number };
    approvedStages: number[];
  };
  symbols: SymbolEntry[];
  animations: AnimationEntry[];
}

export interface SheetInfo {
  ms: number;
  loop: boolean;
  rest: { x: number; y: number; w: number; h: number };
  v: number;
  priority: number;
  interruptible: boolean;
  fallback: string | null;
  fps: number;
}

interface LoadedSheet {
  frames: Texture[];
  base: Texture;
  url: string;
  used: number;
}

const DEFAULT_REST = { x: 0.07, y: 0.07, w: 0.86, h: 0.86 };
const sheets = new Map<string, SheetInfo>();
const entries = new Map<string, AnimationEntry>();
const symbols = new Map<string, SymbolEntry>();
const loaded = new Map<string, LoadedSheet>();
const loading = new Set<string>();
const LIMIT = 24; // ~96 MB GPU memory cap (4 MB per 1024x1024 RGBA texture)

let registryData: AssetRegistry | null = null;
export const EMPTY = Texture.EMPTY;

/** Loads /anim/registry.json (with fallback to /anim/index.json). */
export async function loadSheetIndex(): Promise<AssetRegistry | null> {
  sheets.clear();
  entries.clear();
  symbols.clear();
  try {
    const r = await fetch('/anim/registry.json', { cache: 'no-cache' });
    if (r.ok && r.headers.get('content-type')?.includes('json')) {
      const reg: AssetRegistry = await r.json();
      registryData = reg;
      for (const sym of reg.symbols) symbols.set(sym.id, sym);
      for (const anim of reg.animations) {
        entries.set(anim.id, anim);
        if (anim.available) {
          sheets.set(anim.id, {
            ms: anim.durationMs,
            loop: anim.loop,
            rest: anim.rest ?? DEFAULT_REST,
            v: anim.version,
            priority: anim.priority,
            interruptible: anim.interruptible,
            fallback: anim.fallbackAnimation,
            fps: anim.fps,
          });
        }
      }
      return reg;
    }
  } catch { /* fallback to index.json */ }

  try {
    const r = await fetch('/anim/index.json', { cache: 'no-cache' });
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null;
    const idx: { statics: string[]; sheets: Record<string, { ms: number; loop: boolean; rest: { x: number; y: number; w: number; h: number }; v: number }> } = await r.json();
    for (const sym of idx.statics) {
      symbols.set(sym, { id: sym, kind: 'object', staticPath: `/anim/${sym}.webp`, blurPath: `/anim/${sym}-blur.webp`, available: true, version: 1, width: 288, height: 288 });
    }
    for (const [id, s] of Object.entries(idx.sheets)) {
      sheets.set(id, { ...s, priority: 50, interruptible: true, fallback: null, fps: Number(((16 / s.ms) * 1000).toFixed(2)) });
    }
  } catch { /* keep empty */ }
  return null;
}

export const getRegistry = () => registryData;
export const getSymbolEntry = (sym: string) => symbols.get(sym);
export const getAnimationEntry = (id: string) => entries.get(id);
export const has = (id: string) => sheets.has(id);
export const info = (id: string) => sheets.get(id)!;

/** Returns the approved master asset path if available, otherwise legacy fallback. */
export function symbolPath(sym: string, blur = false): string {
  const s = symbols.get(sym);
  if (s?.available) return `${blur ? s.blurPath : s.staticPath}?v=${s.version}`;
  return `/art/${sym}${blur ? '-blur' : ''}.webp`;
}

/** Resolves the best available animation ID for a symbol given preferred state codes and fallback chains. */
export function resolveAnimation(sym: string, preferredStates: string[]): string | null {
  const visited = new Set<string>();
  const queue = preferredStates.map(st => (st.includes('-') ? st : `${sym}-${st}`));
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    if (sheets.has(id)) return id;
    const e = entries.get(id);
    if (e?.fallbackAnimation && !visited.has(e.fallbackAnimation)) {
      queue.push(e.fallbackAnimation);
    }
  }
  return null;
}

function fetchSheet(id: string): Promise<boolean> {
  if (!has(id)) return Promise.resolve(false);
  if (loaded.has(id)) return Promise.resolve(true);
  if (loading.has(id)) return Promise.resolve(false);
  loading.add(id);
  const s = sheets.get(id)!;
  const url = `/anim/${id}.webp?v=${s.v}`;
  return Assets.load<Texture>({ src: url, parser: 'loadTextures' })
    .then(base => {
      const c = base.width / 4;
      loaded.set(id, {
        base,
        url,
        used: performance.now(),
        frames: Array.from({ length: 16 }, (_, n) =>
          new Texture({ source: base.source, frame: new Rectangle((n % 4) * c, (n >> 2) * c, c, c) }),
        ),
      });
      trim();
      return true;
    })
    .catch(() => false)
    .finally(() => loading.delete(id));
}

/** Drops sheets unused for >20s when over the GPU memory cap. */
function trim() {
  const now = performance.now();
  const old = [...loaded].filter(([, l]) => now - l.used > 20_000).sort((a, b) => a[1].used - b[1].used);
  while (loaded.size > LIMIT && old.length) {
    const [id, l] = old.shift()!;
    loaded.delete(id);
    for (const f of l.frames) f.destroy();
    void Assets.unload(l.url);
  }
}

/** Preloads high-priority sheets up to the cache budget. */
export function preload(ids: string[]) {
  for (const id of ids.filter(has).slice(0, LIMIT - 4)) void fetchSheet(id);
}

/** Ensures a sheet is loaded (async, useful for preview tools). */
export async function ensureLoaded(id: string): Promise<boolean> {
  if (loaded.has(id)) return true;
  return fetchSheet(id);
}

/** True when the sheet is decoded and ready to draw now; kicks off lazy load otherwise. */
export function ready(id: string): boolean {
  if (loaded.has(id)) return true;
  void fetchSheet(id);
  return false;
}

/** Releases all cached animation textures (useful for cleanup / memory profiling). */
export function clearSheetCache() {
  for (const [, l] of loaded) {
    for (const f of l.frames) f.destroy();
    void Assets.unload(l.url);
  }
  loaded.clear();
}

export function cacheStats() {
  return {
    availableSheets: sheets.size,
    loadedSheets: loaded.size,
    loadingSheets: loading.size,
    limit: LIMIT,
    estimatedGpuMb: loaded.size * 4,
  };
}

/** Displays one frame (0..15) of a loaded 4x4 sprite sheet with exact pivot and scale alignment. */
export function show(s: Sprite, id: string, frame: number, size: number, foot = false) {
  const l = loaded.get(id), i = sheets.get(id);
  if (!l || !i || s.destroyed) return;
  l.used = performance.now();
  const idx = Math.max(0, Math.min(15, Math.floor(frame)));
  const t = l.frames[idx];
  const { x, y, w, h } = i.rest;
  s.texture = t;
  s.anchor.set(x + w / 2, foot ? y + h : y + h / 2);
  s.scale.set(size / ((foot ? h : Math.max(w, h)) * t.width));
}

export interface FilmOptions {
  repeat?: number;
  delay?: number;
  foot?: boolean;
  reducedMotion?: boolean;
  then?: () => void;
  onFrame?: (frame: number) => void;
}

/** Plays a 16-frame sprite sheet on a PixiJS Sprite with reduced-motion and completion support. */
export function film(s: Sprite, id: string, size: number, o: FilmOptions = {}) {
  const meta = sheets.get(id);
  if (!meta) return gsap.delayedCall(0, () => o.then?.());
  show(s, id, 0, size, o.foot);
  if (o.reducedMotion) {
    return gsap.delayedCall(o.delay ?? 0, () => o.then?.());
  }
  const c = { f: 0 };
  return gsap.to(c, {
    f: 16,
    duration: meta.ms / 1000,
    ease: 'none',
    delay: o.delay ?? 0,
    repeat: o.repeat ?? (meta.loop ? -1 : 0),
    onUpdate: () => {
      const f = Math.max(0, Math.min(15, Math.floor(c.f)));
      show(s, id, f, size, o.foot);
      o.onFrame?.(f);
    },
    onComplete: o.then,
  });
}

/** Reusable priority-aware animation controller for a single Sprite. */
export class SpriteAnimator {
  private currentId: string | null = null;
  private currentPriority = -1;
  private currentInterruptible = true;
  private tween: gsap.core.Animation | null = null;

  constructor(private sprite: Sprite, private size: number, private foot = false) {}

  get activeId() { return this.currentId; }

  play(id: string, opts: { force?: boolean; reducedMotion?: boolean; repeat?: number; delay?: number; then?: () => void } = {}): boolean {
    const meta = sheets.get(id);
    if (!meta || !ready(id)) return false;
    if (!opts.force && this.currentId && !this.currentInterruptible && meta.priority < this.currentPriority) {
      return false;
    }
    this.stop();
    this.currentId = id;
    this.currentPriority = meta.priority;
    this.currentInterruptible = meta.interruptible;
    this.tween = film(this.sprite, id, this.size, {
      foot: this.foot,
      repeat: opts.repeat,
      delay: opts.delay,
      reducedMotion: opts.reducedMotion,
      then: () => {
        this.currentId = null;
        this.currentPriority = -1;
        this.currentInterruptible = true;
        opts.then?.();
      },
    });
    return true;
  }

  stop() {
    this.tween?.kill();
    this.tween = null;
    this.currentId = null;
    this.currentPriority = -1;
    this.currentInterruptible = true;
  }

  dispose() {
    this.stop();
    if (!this.sprite.destroyed) this.sprite.texture = EMPTY;
  }
}
