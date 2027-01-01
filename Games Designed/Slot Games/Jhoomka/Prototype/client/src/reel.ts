import { gsap } from 'gsap';
import { Container, Graphics, Sprite } from 'pixi.js';
import { ROWS } from '../../shared/engine.ts';
import { tex } from './art.ts';
export const CW = 112;
/** Row height and symbol size follow the cabinet: shorter rows on wide screens, square ones on phones. */
export let CH = 93.6, FIT = 100;
export function setCell(h: number, fit: number) { CH = h; FIT = fit; }
const EXTRA = 2, BLUR_AT = 13; // cells per second

/** One reel. `pos` counts cells travelled; the symbol with index n sits at row (pos - n). */
export class Reel {
  readonly view = new Container();
  calm = false;
  private cells: { s: Sprite; n: number; blur: boolean }[] = [];
  private known = new Map<number, string>();
  private pos = 0; private speed = 0; private at = 0; private was = 0; private when = 0; private blur = false;
  private motion: gsap.core.Animation | null = null; private settle: gsap.core.Timeline | null = null;
  constructor(private strip: string[]) {
    this.view.addChild(this.window); this.view.mask = this.window; this.resize();
    for (let i = 0; i < ROWS + EXTRA; i++) { const s = new Sprite(); s.anchor.set(0.5); this.view.addChild(s); this.cells.push({ s, n: NaN, blur: false }); }
  }
  private window = new Graphics();
  resize() { this.window.clear().rect(0, 0, CW, CH * ROWS).fill(0xffffff); if (this.known.size) this.draw(true); }
  useStrip(strip: string[]) { this.strip = strip; }
  private symbol(n: number) {
    let s = this.known.get(n);
    if (!s) { this.at = (this.at + this.strip.length - 1) % this.strip.length; s = this.strip[this.at]; this.known.set(n, s); }
    return s;
  }
  show(symbols: string[]) { this.settle?.kill(); this.known.clear(); this.pos = this.was = 0; this.blur = false; symbols.forEach((s, row) => this.known.set(-row, s)); this.draw(true); }
  private draw(force = false) {
    const now = performance.now(), dt = (now - this.when) / 1000;
    if (!force && dt > 0.001) { this.blur = !this.calm && (this.pos - this.was) / dt > BLUR_AT; this.was = this.pos; } this.when = now;
    const top = Math.floor(this.pos) + 1, N = this.cells.length;
    for (let i = 0; i < N; i++) {
      const n = top - i, c = this.cells[((n % N) + N) % N];
      if (c.n !== n || c.blur !== this.blur || force) {
        c.n = n; c.blur = this.blur; const name = this.symbol(n); c.s.texture = tex[this.blur ? name + '-blur' : name];
        if (this.blur) { c.s.width = FIT; c.s.height = CH * 1.25; } else c.s.scale.set(FIT / 288);
        c.s.alpha = 1; c.s.rotation = 0;
      }
      c.s.position.set(CW / 2, (this.pos - n + 0.5) * CH);
    }
    if (this.known.size > 40) for (const k of this.known.keys()) if (k < top - 12) this.known.delete(k);
  }
  start(speed: number, delay: number) {
    this.motion?.kill(); this.settle?.kill(); this.speed = 0; this.at = Math.floor(Math.random() * this.strip.length);
    this.motion = gsap.timeline({ delay }).to(this, { pos: this.pos - 0.34, duration: 0.12, ease: 'power2.out', onUpdate: () => this.draw() }).to(this, { pos: this.pos + 0.4, duration: 0.08, ease: 'power2.in', onUpdate: () => this.draw() }).add(() => { this.speed = speed; });
  }
  tick(dt: number) { if (this.speed) { this.pos += this.speed * dt; this.draw(); } }
  /** Lands exactly on the server's symbols. `above` is the real symbol just over the window. */
  stop(symbols: string[], above: string, speed: number): Promise<void> {
    this.motion?.kill(); this.speed = 0; // also cancels a start that has not happened yet
    const target = Math.ceil(this.pos) + ROWS + 1;
    for (const k of this.known.keys()) if (k > target - ROWS) this.known.delete(k);
    symbols.forEach((s, row) => this.known.set(target - row, s)); this.known.set(target + 1, above);
    const bounce = 0.85, duration = ((target - this.pos) * (3 + bounce)) / speed;
    return new Promise(done => { this.motion = gsap.to(this, { pos: target, duration, ease: `back.out(${bounce})`, onUpdate: () => this.draw(), onComplete: () => { this.show(symbols); this.squash(); done(); } }); });
  }
  private squash() {
    if (this.calm) return; const k = FIT / 288; this.settle = gsap.timeline();
    for (let y = 0; y < ROWS; y++) this.settle.fromTo(this.cell(y).scale, { x: k * 1.1, y: k * 0.86 }, { x: k, y: k, duration: 0.42, ease: 'elastic.out(1.1,0.42)' }, y * 0.012);
  }
  cell(row: number): Sprite { return this.cells.find(c => c.n === -row)!.s; }
  reset() { this.settle?.kill(); for (const c of this.cells) if (!c.blur) { c.s.alpha = 1; c.s.scale.set(FIT / 288); } }
}
