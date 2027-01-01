import { gsap } from 'gsap';
import { Container, Graphics, Sprite } from 'pixi.js';
import { tex } from './art.ts';
const COLORS = [0xffd34d, 0xff5fb0, 0x49e3de, 0xff8a2b];

/** The cinema street behind the cabinet: neon night in the base game, a brighter party during free spins. */
export class World {
  readonly view = new Container();
  calm = false;
  private night_ = new Sprite(tex.backdrop_night); private party = new Sprite(tex.backdrop_party); private halo = new Sprite(tex.glow);
  private motes: { s: Sprite; x: number; y: number; v: number; p: number; r: number }[] = []; private beams: Graphics[] = [];
  private strings = new Container(); private bulbs: { glow: Sprite; i: number }[] = [];
  private t = 0; private W = 0; private H = 0; private lit = 0; private k = 1;
  constructor() {
    for (const s of [this.night_, this.party]) s.anchor.set(0.5, 1);
    this.halo.anchor.set(0.5); this.halo.blendMode = 'add'; this.halo.tint = 0xff3fa8;
    for (let i = 0; i < 4; i++) { const b = new Graphics(); for (const [w, a] of [[150, 0.06], [105, 0.07], [60, 0.08]]) b.poly([-6, 0, 6, 0, w, -1500, -w, -1500]).fill({ color: COLORS[(i + 1) % 4], alpha: a }); b.blendMode = 'add'; b.alpha = 0; this.beams.push(b); }
    for (let i = 0; i < 34; i++) { const s = new Sprite(tex.glow); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = COLORS[i % 4]; this.motes.push({ s, x: (i * 0.618) % 1, y: (i * 0.377) % 1, v: 0.008 + Math.random() * 0.014, p: Math.random() * 6.28, r: i % 7 ? 0.05 + Math.random() * 0.09 : 0.3 + Math.random() * 0.3 }); }
    this.view.addChild(this.night_, this.party, this.halo, ...this.beams, ...this.motes.map(m => m.s), this.strings); this.party.alpha = 0;
  }
  night(on: boolean) { gsap.to(this, { lit: on ? 1 : 0, duration: this.calm ? 0 : 1.1, onUpdate: () => this.light() }); }
  private light() { this.party.alpha = this.lit; for (const b of this.beams) b.alpha = this.lit; }
  /** `floor` is where the cabinet stands. */
  resize(W: number, H: number, floor: number) {
    this.W = W; this.H = H; const { width: w, height: h } = tex.backdrop_night, k = Math.max(W / w, H / h) * 1.03; this.k = Math.min(1.3, Math.max(0.6, H / 760));
    for (const s of [this.night_, this.party]) { s.scale.set(k); s.position.set(W / 2, H + Math.max(0, h * k - H) * 0.35); }
    this.halo.position.set(W / 2, floor * 0.5); this.halo.scale.set(Math.max(W * 0.9, 900) / 128, H * 1.15 / 128);
    this.beams.forEach((b, i) => { b.position.set(W * (0.06 + i * 0.293), H); b.scale.set(this.k); });
    this.buildLights(); this.light(); this.place();
  }
  private buildLights() {
    this.strings.removeChildren().forEach(c => c.destroy({ children: true })); this.bulbs = []; const wire = new Graphics(), { W, k } = this; this.strings.addChild(wire);
    const spans = Math.max(2, Math.round(W / 360)), sw = W / spans, sag = 92 * k; let i = 0;
    for (let s = 0; s < spans; s++) {
      wire.moveTo(s * sw, -14).quadraticCurveTo((s + 0.5) * sw, -14 + sag, (s + 1) * sw, -14).stroke({ width: 2.5, color: 0x12062f });
      for (let n = 1; n < 9; n++) {
        const t = n / 9, c = COLORS[i % 4], box = new Container(), glow = new Sprite(tex.glow), bulb = new Graphics().roundRect(-4, -2, 8, 7, 2).fill(0x8c93b8).rect(-4, 0, 8, 1.5).fill(0x3a3f66).ellipse(0, 13, 7, 9).fill(c).ellipse(0, 14, 4, 5.5).fill({ color: 0xffffff, alpha: 0.65 }).ellipse(-2.6, 9, 1.6, 2.6).fill(0xffffff);
        box.position.set((s + t) * sw, -14 + 2 * t * (1 - t) * sag); box.scale.set(k * 0.9); glow.anchor.set(0.5); glow.y = 13; glow.scale.set(0.62); glow.tint = c; glow.blendMode = 'add'; box.addChild(glow, bulb); this.strings.addChild(box); this.bulbs.push({ glow, i: i++ });
      }
    }
  }
  private place() { for (const m of this.motes) { m.s.position.set((((m.x + Math.sin(this.t * 0.25 + m.p) * 0.02) % 1) + 1) % 1 * this.W, (((m.y - this.t * m.v) % 1) + 1) % 1 * this.H); m.s.scale.set(m.r * this.k * 1.6); m.s.alpha = (m.r > 0.25 ? 0.16 : 0.75) * (0.55 + 0.45 * Math.sin(this.t * 1.4 + m.p)); } }
  tick(dt: number, beat: number) {
    if (this.calm) { this.halo.alpha = 0.3; return; }
    this.t += dt; this.place(); this.halo.alpha = 0.26 + 0.1 * Math.max(0, Math.cos(beat * Math.PI));
    for (const b of this.bulbs) b.glow.alpha = 0.35 + 0.6 * Math.max(0, Math.sin(beat * 3.1416 + b.i * 0.8));
    if (this.lit > 0) this.beams.forEach((b, i) => { b.rotation = Math.sin(this.t * 0.7 + i * 1.7) * 0.42; });
  }
}
