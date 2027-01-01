import { gsap } from 'gsap';
import { Container, FillGradient, Graphics, Sprite } from 'pixi.js';
import { C, tex } from './art.ts';
const sky = (stops: [number, number][]) => new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, textureSpace: 'local', colorStops: stops.map(([offset, color]) => ({ offset, color })) });
const DUSK = () => sky([[0, 0x35146e], [0.42, 0x8c1d86], [0.72, 0xe4426f], [1, 0xffa04d]]);
const DARK = () => sky([[0, 0x0a0730], [0.55, 0x2a1268], [1, 0x7b1b86]]);

/** The street behind the reels: dusk in the base game, a lit-up night during free spins. */
export class World {
  readonly view = new Container();
  calm = false;
  private dusk = new Graphics(); private dark = new Graphics(); private stars = new Container(); private sun = new Container(); private rays = new Graphics();
  private clouds: Graphics[] = []; private far = new Graphics(); private near = new Container(); private shade = new Graphics(); private windows = new Graphics(); private road = new Graphics();
  private beams: Graphics[] = []; private strings = new Container(); private bulbs: { glow: Sprite; i: number }[] = []; private kites: Container[] = []; private car = new Container(); private birds = new Graphics();
  private t = 0; private W = 0; private H = 0; private ground = 0; private drive = 6; private dir = 1; private lit = 0;
  constructor() {
    const ring = new Sprite(tex.glow); ring.anchor.set(0.5); ring.scale.set(5.2); ring.tint = 0xffb04d; ring.alpha = 0.55; ring.blendMode = 'add';
    const disc = new Graphics().circle(0, 0, 118).fill(0xffd34d); for (let i = 0; i < 4; i++) disc.rect(-120, 30 + i * 22, 240, 5 + i * 3).fill(0xf0627a);
    this.sun.addChild(this.rays, ring, disc);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; this.rays.poly([0, 0, Math.cos(a) * 1500, Math.sin(a) * 1500, Math.cos(a + 0.19) * 1500, Math.sin(a + 0.19) * 1500]).fill({ color: 0xffd34d, alpha: 0.1 }); }
    for (let i = 0; i < 70; i++) { const s = new Sprite(tex.spark); s.anchor.set(0.5); s.scale.set(0.06 + Math.random() * 0.16); this.stars.addChild(s); }
    for (let i = 0; i < 4; i++) { const g = new Graphics().roundRect(-76, 2, 158, 26, 13).fill(0xa4459a); for (const [x, y, r] of [[-44, 4, 22], [-12, -10, 33], [26, -3, 26]]) g.circle(x, y, r).fill(0xa4459a); this.clouds.push(g); }
    for (let i = 0; i < 3; i++) {
      const k = new Container(), c = [C.teal, C.gold, C.magenta][i];
      k.addChild(new Graphics().moveTo(0, 26).bezierCurveTo(-14, 60, 18, 80, -4, 120).stroke({ width: 3, color: C.cream, alpha: 0.7 }), new Graphics().poly([0, -28, 22, 0, 0, 28, -22, 0]).fill(c).poly([0, -28, 22, 0, 0, 0]).fill({ color: 0xffffff, alpha: 0.3 }).poly([0, 28, -7, 40, 7, 40]).fill(c)); this.kites.push(k);
    }
    for (let i = 0; i < 4; i++) { const b = new Graphics().poly([-9, 0, 9, 0, 150, -1400, -150, -1400]).fill({ color: [0xff5fb0, 0x49e3de, 0xffd34d, 0xff8a2b][i], alpha: 0.2 }); b.blendMode = 'add'; this.beams.push(b); }
    const body = new Sprite(tex.CAR); body.anchor.set(0.5, 0.9); this.car.addChild(body);
    this.view.addChild(this.dusk, this.dark, this.stars, this.sun, ...this.clouds, ...this.kites, this.birds, this.far, this.near, this.shade, this.windows, ...this.beams, this.road, this.car, this.strings);
    this.dark.alpha = this.stars.alpha = this.shade.alpha = this.windows.alpha = 0; for (const b of this.beams) b.alpha = 0;
  }
  night(on: boolean) {
    const duration = this.calm ? 0 : 1.1; gsap.to(this, { lit: on ? 1 : 0, duration, onUpdate: () => this.light() });
  }
  private light() {
    const n = this.lit; this.dark.alpha = this.stars.alpha = n; this.sun.alpha = 1 - n; this.sun.y = this.ground - 190 * this.u + n * 320; this.shade.alpha = n * 0.55; this.windows.alpha = n; const v = Math.round(255 * (1 - n * 0.62)); for (const c of this.clouds) c.tint = (v << 16) | (v << 8) | Math.min(255, v + 40); for (const b of this.beams) b.alpha = n;
  }
  private get u() { return Math.min(1.35, Math.max(0.55, this.H / 760)); }
  resize(W: number, H: number, hud: number) {
    this.W = W; this.H = H; this.ground = H - hud; const g = this.ground, u = this.u;
    this.dusk.clear().rect(0, 0, W, g + 4).fill(DUSK()); this.dark.clear().rect(0, 0, W, g + 4).fill(DARK());
    this.sun.position.set(W * (W > H ? 0.2 : 0.5), g - 190 * u); this.sun.scale.set(u * (W > H ? 1.25 : 1.5));
    this.stars.children.forEach((s, i) => s.position.set(((i * 0.618) % 1) * W, ((i * 0.377) % 1) * g * 0.7));
    this.clouds.forEach((c, i) => { c.position.set(((i * 0.31 + 0.1) % 1) * W, (70 + ((i * 47) % 130)) * u); c.scale.set(u * (0.8 + (i % 2) * 0.5)); });
    this.buildTown(W, g, u);
    this.road.clear().rect(0, g - 22 * u, W, 260).fill(0x2c1250).rect(0, g - 22 * u, W, 5 * u).fill(0xffb45a);
    this.beams.forEach((b, i) => { b.position.set(W * (0.08 + i * 0.28), g); b.scale.set(u); });
    this.buildLights(W, u); this.car.scale.set((W > H ? 0.42 : 0.3) * u); this.light();
  }
  private buildTown(W: number, g: number, u: number) {
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), f = this.far.clear();
    for (let x = -40; x < W + 60;) { // hazy skyline
      const w = (60 + r() * 90) * u, h = (150 + r() * 130) * u, col = 0x8a2379; f.rect(x, g - h, w, h).fill(col);
      const k = r(); if (k < 0.3) f.circle(x + w / 2, g - h, w * 0.33).fill(col).rect(x + w / 2 - 2, g - h - w * 0.55, 4, w * 0.3).fill(col); else if (k < 0.55) f.rect(x + w * 0.2, g - h - 26 * u, w * 0.35, 20 * u).fill(col).rect(x + w * 0.25, g - h - 8 * u, 4 * u, 10 * u).fill(col); else if (k < 0.7) f.poly([x, g - h, x + w / 2, g - h - 34 * u, x + w, g - h]).fill(col);
      x += w * 0.92;
    }
    this.near.removeChildren().forEach(c => c.destroy()); this.windows.clear(); const b = new Graphics(); this.near.addChild(b);
    const walls = [0x12968f, 0xd9477a, 0xe98532, 0x6a3ab2, 0xd6a72c];
    for (let x = -20 * u, i = 0; x < W + 40; i++) {
      const w = (118 + r() * 60) * u, floors = 1 + ((i * 2 + 1) % 3), h = (62 + floors * 54) * u, y = g - h, col = walls[i % 5];
      b.rect(x, y, w, h).fill(col).rect(x + w * 0.78, y, w * 0.22, h).fill({ color: 0x2b0b4a, alpha: 0.26 }).rect(x, y, 4 * u, h).fill({ color: 0xffffff, alpha: 0.25 });
      b.rect(x - 5 * u, y - 9 * u, w + 10 * u, 11 * u).fill(C.cream).rect(x - 5 * u, y - 1 * u, w + 10 * u, 4 * u).fill({ color: 0x2b0b4a, alpha: 0.3 });
      if (i % 2) for (let k = 0; k < 6; k++) b.circle(x + (w / 5) * k, y - 12 * u, 6 * u).fill(C.cream); else b.roundRect(x + w * 0.16, y - 42 * u, 38 * u, 30 * u, 5 * u).fill(0x2b0b4a).rect(x + w * 0.2, y - 14 * u, 4 * u, 8 * u).fill(0x2b0b4a);
      for (let fl = 0; fl < floors; fl++) for (let k = 0; k < 2; k++) {
        const wx = x + w * (0.14 + k * 0.36), wy = y + (18 + fl * 54) * u, ww = 26 * u, wh = 34 * u, arch = (G: Graphics, c: number, a = 1) => G.roundRect(wx, wy, ww, wh, 12 * u).fill({ color: c, alpha: a });
        arch(b, 0x3b1260); b.rect(wx - 8 * u, wy + 4 * u, 8 * u, wh - 4 * u).fill(walls[(i + 2) % 5]).rect(wx + ww, wy + 4 * u, 8 * u, wh - 4 * u).fill(walls[(i + 2) % 5]).rect(wx - 10 * u, wy + wh, ww + 20 * u, 4 * u).fill(C.cream);
        if ((i + fl + k) % 3) arch(this.windows, 0xffd667);
      }
      const ay = g - 50 * u; for (let k = 0; k < 6; k++) { const aw = (w * 0.86) / 6, ax = x + w * 0.05 + k * aw; b.rect(ax, ay, aw, 16 * u).fill(k % 2 ? C.cream : C.magenta).circle(ax + aw / 2, ay + 16 * u, aw / 2).fill(k % 2 ? C.cream : C.magenta); }
      x += w + 3 * u;
    }
    for (const px of [0.035, 0.97]) { // palms frame the picture
      const x = W * px, h = 330 * u, lean = px < 0.5 ? 30 * u : -30 * u, p = new Graphics();
      p.moveTo(-9 * u, 0).quadraticCurveTo(-4 * u, -h * 0.5, lean - 5 * u, -h).lineTo(lean + 5 * u, -h).quadraticCurveTo(10 * u, -h * 0.5, 11 * u, 0).fill(0x4a1a4f);
      for (let k = 0; k < 8; k++) { const a = -3.5 + k * 0.56, L = (k % 2 ? 105 : 125) * u, ex = lean + Math.cos(a) * L, ey = -h + Math.sin(a) * L * 0.55 + 42 * u, mx = lean + Math.cos(a) * L * 0.55, my = -h + Math.sin(a) * L * 0.8 - 16 * u; p.moveTo(lean, -h).quadraticCurveTo(mx, my, ex, ey).quadraticCurveTo(mx, my + 30 * u, lean, -h).fill(k % 2 ? 0x0d6e5b : 0x128a6c); }
      for (const [cx, cy] of [[-9, 8], [8, 11], [0, 16]]) p.circle(lean + cx * u, -h + cy * u, 9 * u).fill(0x7a3b1c);
      p.position.set(x, g); this.near.addChild(p);
    }
    this.shade.clear().rect(0, 0, W, g + 4).fill(0x0d0637);
  }
  private buildLights(W: number, u: number) {
    this.strings.removeChildren().forEach(c => c.destroy({ children: true })); this.bulbs = []; const wire = new Graphics(); this.strings.addChild(wire);
    const spans = Math.max(2, Math.round(W / 330)), sw = W / spans, top = 52; let i = 0;
    for (let s = 0; s < spans; s++) {
      wire.moveTo(s * sw, top).quadraticCurveTo((s + 0.5) * sw, top + 64 * u, (s + 1) * sw, top).stroke({ width: 3, color: 0x2b0b4a });
      for (let k = 1; k < 9; k++) {
        const t = k / 9, x = (s + t) * sw, y = top + 2 * t * (1 - t) * 64 * u, c = [0xffd34d, 0xff5fb0, 0x49e3de, 0xff8a2b][i % 4], box = new Container(); box.position.set(x, y);
        const glow = new Sprite(tex.glow); glow.anchor.set(0.5); glow.y = 9; glow.scale.set(0.46); glow.tint = c; glow.blendMode = 'add';
        box.addChild(glow, new Graphics().rect(-3, 0, 6, 5).fill(0x2b0b4a).ellipse(0, 10, 5, 7).fill(c).circle(-1.5, 8, 1.6).fill(0xffffff)); this.strings.addChild(box); this.bulbs.push({ glow, i: i++ });
      }
    }
  }
  tick(dt: number, beat: number) {
    if (this.calm) { this.car.visible = false; return; }
    const t = (this.t += dt), { W, ground: g, u } = this;
    this.rays.rotation += dt * 0.05;
    this.clouds.forEach((c, i) => { c.x += dt * (6 + i * 3) * u; if (c.x > W + 120) c.x = -120; });
    this.kites.forEach((k, i) => { k.position.set(W * [0.12, 0.86, 0.55][i] + Math.sin(t * 0.5 + i * 2) * 46 * u, (150 + i * 34) * u + Math.sin(t * 0.9 + i) * 22 * u); k.rotation = Math.sin(t * 1.3 + i) * 0.25 + 0.2; k.scale.set(u * 0.8); k.alpha = 1 - this.lit; });
    for (const b of this.bulbs) b.glow.alpha = 0.4 + 0.5 * Math.max(0, Math.sin(beat * 3.1416 + b.i * 0.8));
    if (this.lit > 0) { this.beams.forEach((b, i) => { b.rotation = Math.sin(t * 0.7 + i * 1.7) * 0.42; }); this.stars.children.forEach((s, i) => { s.alpha = 0.55 + 0.45 * Math.sin(t * 1.6 + i); }); }
    if ((this.drive -= dt) < 0) { if (!this.car.visible) { this.car.visible = true; this.dir = -this.dir; this.car.x = this.dir > 0 ? -90 : W + 90; this.car.children[0].scale.x = this.dir; } this.car.x += dt * this.dir * 150 * u; this.car.y = g - 2 + Math.abs(Math.sin(t * 9)) * -3; if (this.car.x < -100 || this.car.x > W + 100) { this.car.visible = false; this.drive = 9 + Math.random() * 10; } }
    this.birds.clear(); for (let i = 0; i < 5; i++) { const x = ((t * 26 + i * 34) % (W + 300)) - 150, y = (128 + Math.abs(i - 2) * 13) * u, f = Math.sin(t * 9 + i) * 6; this.birds.moveTo(x - 10, y - f).quadraticCurveTo(x - 4, y - 4, x, y).quadraticCurveTo(x + 4, y - 4, x + 10, y - f).stroke({ width: 2.5, color: 0x2b0b4a, alpha: 1 - this.lit }); }
  }
}
