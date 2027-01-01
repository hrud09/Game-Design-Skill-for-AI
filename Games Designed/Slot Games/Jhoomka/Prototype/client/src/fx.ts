import { gsap } from 'gsap';
import { Container, Sprite } from 'pixi.js';
import { tex } from './art.ts';
interface Bit { s: Sprite; vx: number; vy: number; g: number; spin: number; life: number; max: number; flip: number; size: number; drag: number }
/** All flying things. One pool with a hard limit, so phones stay smooth. */
export class Fx {
  readonly view = new Container(); calm = false; private bits: Bit[] = []; private pool: Sprite[] = [];
  private add(kind: string, x: number, y: number, size: number, o: Partial<Bit> & { tint?: number; glow?: boolean } = {}) {
    if (this.calm || this.bits.length > 260) return;
    const s = this.pool.pop() ?? new Sprite(); s.texture = tex[kind]; s.anchor.set(0.5); s.position.set(x, y); s.tint = o.tint ?? 0xffffff; s.blendMode = o.glow ? 'add' : 'normal'; s.alpha = 1; s.rotation = Math.random() * 6; s.visible = true;
    const k = size / Math.max(s.texture.width, s.texture.height); s.scale.set(k); this.view.addChild(s);
    this.bits.push({ s, vx: 0, vy: 0, g: 0, spin: 0, life: 1, max: o.life ?? 1, flip: 0, drag: 0, ...o, size: k });
  }
  burst(x: number, y: number, n: number, tint = 0xffe08a, power = 260, size = 26) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = power * (0.35 + Math.random()); this.add('spark', x, y, size * (0.5 + Math.random()), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, life: 0.35 + Math.random() * 0.4, spin: 6, tint, glow: true }); } }
  petals(W: number, n: number) { for (let i = 0; i < n; i++) this.add('petal', Math.random() * W, -20 - Math.random() * 260, 18 + Math.random() * 16, { vx: -30 + Math.random() * 60, vy: 90 + Math.random() * 110, spin: Math.random() * 5 - 2.5, flip: 3 + Math.random() * 3, life: 7 }); }
  fountain(x: number, y: number, n: number, H: number, kinds = ['coin']) { for (let i = 0; i < n; i++) this.add(kinds[i % kinds.length], x + Math.random() * 40 - 20, y, 30 + Math.random() * 26, { vx: (Math.random() - 0.5) * H * 1.1, vy: -H * (0.85 + Math.random() * 0.7), g: H * 1.5, spin: Math.random() * 8 - 4, flip: 6 + Math.random() * 8, life: 3.5 }); }
  ember(x: number, y: number) { this.add('spark', x, y, 12 + Math.random() * 12, { vy: -180 - Math.random() * 160, vx: Math.random() * 40 - 20, life: 0.8, glow: true, tint: 0xffc933 }); }
  /** Coins leave the winning symbols and land in the win counter. */
  collect(from: { x: number; y: number }[], to: { x: number; y: number }, n: number, landed: () => void) {
    if (this.calm) return;
    for (let i = 0; i < n; i++) {
      const p = from[i % from.length], s = new Sprite(tex.coin); s.anchor.set(0.5); s.scale.set(0); s.position.set(p.x, p.y); this.view.addChild(s); const spread = 70, mx = p.x + (Math.random() - 0.5) * spread * 2, my = p.y - Math.random() * spread;
      gsap.timeline({ delay: i * 0.035, onComplete: () => { s.destroy(); landed(); } }).to(s.scale, { x: 0.34, y: 0.34, duration: 0.16 }).to(s, { x: mx, y: my, duration: 0.22, ease: 'power2.out' }, 0).to(s, { x: to.x, duration: 0.42, ease: 'power1.in' }, 0.24).to(s, { y: to.y, duration: 0.42, ease: 'power3.in' }, 0.24).to(s.scale, { x: 0.2, y: 0.2, duration: 0.42 }, 0.24);
    }
  }
  tick(dt: number, H: number) {
    this.bits = this.bits.filter(b => {
      b.life -= dt; const s = b.s; b.vy += b.g * dt; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; }
      s.x += b.vx * dt; s.y += b.vy * dt; s.rotation += b.spin * dt; s.scale.x = b.flip ? b.size * Math.cos(b.life * b.flip) : b.size; s.alpha = Math.min(1, (b.life / b.max) * 2.5);
      if (b.life > 0 && !(s.y > H + 60 && b.vy > 0)) return true; s.visible = false; this.view.removeChild(s); this.pool.push(s); return false;
    });
  }
}
