import { gsap } from 'gsap';
import { Application, Container, FillGradient, Graphics, Sprite, Text } from 'pixi.js';
import { ROWS } from '../../shared/engine.ts';
import type { GameConfig, LineWin } from '../../shared/types.ts';
import { Actor } from './actor.ts';
import { C, FONT, loadArt, PEOPLE, still, tex, type Pose } from './art.ts';
import { Fx } from './fx.ts';
import { CH, CW, FIT, Reel } from './reel.ts';
import { film, preload, ready, resolveAnimation } from './sheets.ts';
import { sfx, sound } from './sound.ts';
import { World } from './world.ts';

const BW = CW * 6, BH = CH * ROWS;
const gold = () => new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, textureSpace: 'local', colorStops: [{ offset: 0.15, color: 0xfff3a8 }, { offset: 0.5, color: 0xffc933 }, { offset: 0.85, color: 0xff8a2b }] });
const label = (text: string, size: number, fill: number | FillGradient = C.cream, stroke = C.night, width = 10) => new Text({ text, style: { fontFamily: FONT, fontWeight: '800', fontSize: size, fill, stroke: { color: stroke, width, join: 'round' }, align: 'center', padding: 12 } });

/** Chunky lettering where every letter can move by itself. */
class WordArt extends Container {
  letters: Container[] = [];
  constructor(text: string, size: number, arch = 0) {
    super(); let x = 0; const pad = size * 0.1;
    for (const ch of text) {
      if (ch === ' ') { x += size * 0.26; continue; }
      const box = new Container(), low = label(ch, size, C.night, C.night, size * 0.26), mid = label(ch, size, C.magenta, C.magenta, size * 0.17), top = label(ch, size, gold(), C.magenta, size * 0.05), w = top.width - size * 0.05 - 0;
      for (const t of [low, mid, top]) t.anchor.set(0.5); low.y = size * 0.09; box.addChild(low, mid, top); box.x = x + w / 2; x += w - pad * 0.35; this.letters.push(box);
    }
    for (const l of [...this.letters]) { l.x -= x / 2; const k = l.x / (x / 2 || 1); l.y = arch * k * k; l.rotation = arch * k * 0.0045; }
    this.letters.forEach((l, i) => { l.zIndex = -i; }); this.letters.forEach(l => this.addChildAt(l, 0));
  }
  get span() { const a = this.letters[0], b = this.letters.at(-1); return a && b ? b.x - a.x + 90 : 1; }
  pop() { this.letters.forEach((l, i) => gsap.from(l.scale, { x: 0, y: 0, duration: 0.55, delay: i * 0.045, ease: 'back.out(2.6)' })); }
  wave(beat: number, h: number) { this.letters.forEach((l, i) => { l.pivot.y = Math.max(0, Math.sin(beat * Math.PI - i * 0.5)) * h; }); }
  free() { still([this, this.scale, ...this.letters.map(l => l.scale)]); this.destroy({ children: true }); }
}
interface Winner { box: Container; r: number; y: number; sym: string }
export interface Show { set(amount: string): void; title(t: string, level: number): void; close(): void }

export class Scene {
  app = new Application();
  reels: Reel[] = []; fx = new Fx(); host!: Actor; world!: World;
  private _calm = false; private cfg!: GameConfig;
  private cam = new Container(); private root = new Container(); private board = new Container(); private lines = new Graphics(); private heat = new Sprite(); private pops = new Container(); private caption = new Container(); private captionText = label('', 27, C.night, C.gold, 1); private captionBack = new Graphics();
  private bulbs: { glow: Sprite; core: Graphics; i: number }[] = []; private bulbMode: 'idle' | 'spin' | 'win' = 'idle'; private bells: { s: Sprite; a: number; v: number }[] = [];
  private logo!: WordArt; private logoBox = new Container(); private badge = new Container(); private badgeText = label('', 27, C.cream, C.night, 5); private dots = new Graphics(); private cameo!: Actor; private cameoIn = 14; private cameoRoom = false;
  private titleBox = new Container(); private titleLogo!: WordArt; private cast: Actor[] = []; private castBox = new Container(); private shows: (() => void)[] = [];
  private winners = new Map<string, Winner>(); private anims: gsap.core.Animation[] = []; private tall = false; private base = { s: 1, x: 0, y: 0 }; private hotReel: number | null = null; private t = 0;

  get calm() { return this._calm; }
  set calm(v: boolean) { this._calm = v; for (const x of [this.fx, this.world, this.host, this.cameo, ...this.reels, ...this.cast]) if (x) x.calm = v; }

  async init(el: HTMLElement) {
    await this.app.init({ resizeTo: el, background: C.purple, antialias: true, autoDensity: true, resolution: Math.min(2, devicePixelRatio || 1), preference: 'webgl' });
    el.append(this.app.canvas); await Promise.all(['700', '800'].map(w => document.fonts.load(`${w} 30px "Baloo 2"`)));
  }
  async build(cfg: GameConfig, progress: (p: number) => void) {
    this.cfg = cfg; await loadArt(cfg, progress);
    this.world = new World(); this.host = new Actor('HER'); this.cameo = new Actor('FAT', undefined, 0.5); this.cameo.view.visible = false; this.cameo.flip = -1;
    this.buildBoard(); this.logo = new WordArt('Jhoomka', 86, 12); this.logoBox.addChild(this.logo, this.earring(158, 48, 0.25));
    this.badge.addChild(new Graphics().roundRect(-148, -40, 296, 80, 22).fill(C.night).roundRect(-144, -40, 288, 74, 20).fill(C.magenta).stroke({ color: C.gold, width: 5 }), this.badgeText, this.dots); this.badgeText.anchor.set(0.5); this.badgeText.y = -14; this.badge.visible = false;
    this.root.addChild(this.cameo.view, this.host.view, this.board, this.logoBox, this.badge);
    this.titleLogo = new WordArt('Jhoomka', 170, 26); this.titleBox.addChild(this.titleLogo, this.earring(300, 64, 0.5));
    this.cast = ['MOT', 'CUR', 'HER', 'FLO', 'FAT'].map((w, i) => new Actor(w, undefined, i * 0.25)); this.cast.forEach(a => { a.dance = 1.6; });
    this.cam.addChild(this.root); this.app.stage.addChild(this.world.view, this.cam, this.titleBox, this.castBox, this.fx.view); this.castBox.sortableChildren = true; this.castBox.addChild(...this.cast.map(a => a.view));
    preload(['SCAT-LAND', 'SCAT-TRIGGER', 'WILD-LAND', 'WILD-WIN', ...['A04', 'A05', 'A11', 'A06', 'A01'].flatMap(c => PEOPLE.map(p => `${p}-${c}`))]);
    this.root.visible = false; this.app.renderer.on('resize', () => this.layout()); this.layout();
    this.app.ticker.add(t => this.tick(Math.min(0.05, t.deltaMS / 1000)));
  }
  private hung: Sprite[] = [];
  private earring(x: number, y: number, k: number) { const s = new Sprite(tex.SCAT); s.anchor.set(0.5, 0.06); s.scale.set(k); s.position.set(x, y); this.hung.push(s); return s; }

  private buildBoard() {
    const f = new Graphics(), P = 24;
    // Bombay Pop Premium B arcade cabinet: chrome outer shell, vibrant pink body, glowing yellow side pillars, deep navy reel window
    f.roundRect(-P - 14, -P - 4, BW + P * 2 + 28, BH + P * 2 + 24, 40).fill({ color: 0x04061e, alpha: 0.65 });
    f.roundRect(-P - 14, -P - 14, BW + P * 2 + 28, BH + P * 2 + 28, 38).fill(0x526499).roundRect(-P - 12, -P - 16, BW + P * 2 + 24, BH + P * 2 + 24, 36).fill(C.chrome);
    f.roundRect(-P - 6, -P - 10, BW + P * 2 + 12, BH + P * 2 + 12, 31).fill(0xa30f58).roundRect(-P - 6, -P - 10, BW + P * 2 + 12, BH + P * 2 + 7, 31).fill(C.magenta);
    f.roundRect(-P - 2, -P - 8, BW + P * 2 + 4, 10, 10).fill({ color: 0xff9ad0, alpha: 0.55 });
    // Glowing neon yellow side pillars with chrome end caps
    for (const px of [-P - 10, BW + P - 4]) {
      f.roundRect(px, 28, 14, BH - 56, 7).fill(C.gold).roundRect(px + 3, 32, 4, BH - 64, 3).fill(0xfff7b8);
      for (const cy of [12, BH - 28]) f.roundRect(px - 2, cy, 18, 16, 5).fill(C.chrome).rect(px - 2, cy + 5, 18, 3).fill(0x6376b0).rect(px - 2, cy + 10, 18, 3).fill(0x6376b0);
    }
    // Inner gold/cyan bezel & deep navy reel background
    f.roundRect(-8, -8, BW + 16, BH + 16, 14).fill(C.deepGold).roundRect(-6, -7, BW + 12, BH + 12, 12).fill(C.gold).rect(0, 0, BW, BH).fill(C.navy);
    for (let r = 0; r < 6; r++) f.rect(r * CW + 2, 0, CW - 4, BH).fill(r % 2 ? C.navyStripe : C.navyMid);
    this.board.addChild(f, this.lines);
    this.heat.texture = tex.column; this.heat.width = CW; this.heat.height = BH; this.heat.tint = C.gold; this.heat.blendMode = 'add'; this.heat.visible = false; this.board.addChild(this.heat);
    for (let r = 0; r < 6; r++) { const reel = new Reel(this.cfg.strips_base[r]); reel.view.x = r * CW; this.reels.push(reel); this.board.addChild(reel.view); }
    const shade = new Sprite(tex.shade); shade.width = BW; shade.height = BH; this.board.addChild(shade);
    const bars = new Graphics(); for (let r = 1; r < 6; r++) bars.rect(r * CW - 2, 0, 4, BH).fill(0x2a357a).rect(r * CW - 1, 0, 1.5, BH).fill(0x78a4ff); this.board.addChild(bars);
    const spots: [number, number][] = [], e = P - 9;
    for (let i = 0; i <= 24; i++) spots.push([(BW / 24) * i, -e - 1]); for (let i = 1; i < 19; i++) spots.push([BW + e, (BH / 19) * i]); for (let i = 24; i >= 0; i--) spots.push([(BW / 24) * i, BH + e - 3]); for (let i = 18; i > 0; i--) spots.push([-e, (BH / 19) * i]);
    spots.forEach(([x, y], i) => { const glow = new Sprite(tex.glow), core = new Graphics().circle(0, 0, 6).fill(0xffffff); glow.anchor.set(0.5); glow.blendMode = 'add'; glow.tint = 0xffc24d; for (const g of [new Graphics().circle(0, 1.5, 7).fill(0x7d0a43), glow, core]) { g.position.set(x, y); this.board.addChild(g); } this.bulbs.push({ glow, core, i }); });
    for (const x of [-22, BW + 22]) { const s = new Sprite(tex.SCAT); s.anchor.set(0.5, 0.05); s.scale.set(0.25); s.position.set(x, -30); this.board.addChild(s); this.bells.push({ s, a: 0, v: 0 }); }
    this.captionText.anchor.set(0.5); this.caption.addChild(this.captionBack, this.captionText); this.caption.position.set(BW / 2, BH + 4); this.caption.visible = false; this.board.addChild(this.pops, this.caption);
  }

  layout() {
    const { width: W, height: H } = this.app.screen, hud = document.getElementById('hud')?.offsetHeight ?? 96, short = H < 480, top = short ? 46 : 62, gap = short ? 14 : 36;
    const tall = (this.tall = W < H * 1.02), w = tall ? 744 : 1090, room = H - top - hud - gap, h = tall ? Math.min(1060, Math.max(900, (room / (W - 8)) * w)) : 592, s = Math.min((W - 8) / w, room / h);
    this.world.resize(W, H, hud); this.base = { s, x: (W - w * s) / 2, y: top + Math.max(0, (room - h * s) / 2) };
    this.root.scale.set(s); this.root.position.set(this.base.x, this.base.y); this.cam.pivot.set(W / 2, H / 2); this.cam.position.set(W / 2, H / 2); this.cam.scale.set(1);
    if (tall) { const by = h - 560; this.board.position.set(36, by); this.logoBox.position.set(W > 0 ? 360 : 0, 76); this.logoBox.scale.set(1.35); this.host.view.position.set(575, by - 34); this.host.view.scale.set(Math.min(0.95, (by - 150) / 320)); this.host.flip = 1; this.badge.position.set(215, by - 96); }
    else { this.board.position.set(376, 42); this.logoBox.position.set(150, 64); this.logoBox.scale.set(0.84); this.host.view.position.set(166, (H - hud - this.base.y) / s + 5); this.host.view.scale.set(0.98); this.host.flip = -1; this.badge.position.set(166, 186); }
    this.cameoRoom = !tall && this.base.x > 55; this.cameo.view.position.set(376 + BW - 40, 330); this.cameo.view.scale.set(0.8);
    const k = Math.min(W / 760, H / 620, 1.35); this.titleBox.position.set(W / 2, tall ? H * 0.2 : H * 0.19); this.titleBox.scale.set(k);
    // Wide screens: one line below the Play button band. Tall screens: a family photo in three rows, standing above the Play button.
    const aw = tall ? Math.min(W * 0.52, H * 0.27) : Math.min(W / 4.2, H * 0.31, 290);
    this.cast.forEach((a, i) => { const d = Math.abs(i - 2); a.view.zIndex = 5 - d; if (tall) { a.view.position.set(W / 2 + (i - 2) * aw * (d === 2 ? 0.27 : 0.5), H - 128 - [0, 0.3, 0.86][d] * aw); a.view.scale.set((aw / 320) * [1.1, 1, 0.9][d]); } else { a.view.position.set(W / 2 + (i - 2) * Math.min(W / 5.1, aw * 0.84), H); a.view.scale.set((aw / 320) * [1.22, 1.05, 0.95][d]); } });
    this.hung[0].visible = !tall;
    for (const c of this.shows) c();
  }
  private tick(dt: number) {
    const H = this.app.screen.height, beat = sound.beat(); this.t += dt; for (const r of this.reels) r.tick(dt);
    this.world.tick(dt, beat); this.fx.tick(dt, H); this.host.tick(dt); if (this.cameo.view.visible) this.cameo.tick(dt); if (this.titleBox.visible) { for (const a of this.cast) a.tick(dt); if (!this.calm) this.titleLogo.wave(beat, 16); }
    for (const b of this.bulbs) {
      const a = this.calm ? 0.6 : this.bulbMode === 'spin' ? Math.max(0.12, Math.sin(b.i * 0.42 - this.t * 11)) : this.bulbMode === 'win' ? 0.5 + 0.5 * Math.sin(b.i * Math.PI + this.t * 9) : 0.28 + 0.6 * Math.max(0, Math.sin(b.i * 0.38 - this.t * 2.2)) ** 2;
      b.glow.alpha = a; b.glow.scale.set(0.2 + a * 0.2); b.core.tint = a > 0.45 ? 0xfff6cf : 0xffb84d;
    }
    if (this.calm) return;
    for (const b of this.bells) { b.v += (-b.a * 60 - b.v * 1.5) * dt; b.a += b.v * dt; b.s.rotation = b.a + Math.sin(beat * Math.PI) * 0.04; }
    this.hung.forEach((s, i) => { s.rotation = Math.sin(beat * Math.PI + i) * 0.16; }); this.logo.wave(beat, 4);
    if (this.hotReel !== null) { this.heat.alpha = 0.55 + 0.35 * Math.sin(this.t * 10); if (Math.random() < 0.6) { const p = this.at(this.hotReel, 4, Math.random() * CW - CW / 2, 40); this.fx.ember(p.x, p.y); } }
    if (this.cameoRoom && this.root.visible && !this.titleBox.visible && !this.shows.length && (this.cameoIn -= dt) < 0) this.peek();
  }
  /** Someone leans out from behind the reels for a look. */
  private peek() {
    this.cameoIn = 16 + Math.random() * 14; const who = PEOPLE.filter(p => p !== this.host.who)[Math.floor(Math.random() * 4)], v = this.cameo.view, out = 376 + BW + 30 + Math.min(70, this.base.x / this.base.s - 30);
    v.visible = true; v.y = 260 + Math.random() * 240; v.x = 376 + BW - 90; v.rotation = 0; this.cameo.play((['glance', 'think', 'smug', 'wow'] as Pose[])[Math.floor(Math.random() * 4)], 3, who);
    gsap.timeline().to(v, { x: out, rotation: 0.16, duration: 0.5, ease: 'back.out(1.5)' }, 0.2).to(v, { x: 376 + BW - 90, rotation: 0, duration: 0.3, ease: 'power2.in' }, 3).add(() => { v.visible = false; });
  }

  /* ---------- title and entrance ---------- */
  title() { this.titleBox.visible = true; this.root.visible = false; this.cast.forEach((a, i) => { a.view.visible = true; a.play((['happy', 'smug', 'yes', 'cool', 'grump'] as Pose[])[i], 2); }); if (!this.calm) { this.titleLogo.pop(); gsap.from(this.cast.map(a => a.view), { y: this.app.screen.height + 360, duration: 0.7, stagger: 0.09, ease: 'back.out(1.3)', delay: 0.25 }); } }
  cheer() { this.cast.forEach((a, i) => { if (Math.random() < 0.4) a.play((['laugh', 'happy', 'wink', 'yes'] as Pose[])[(i + Math.floor(this.t)) % 4], 1.5); }); }
  async enter() {
    const H = this.app.screen.height;
    if (!this.calm) {
      this.cast.forEach(a => a.play('yes', 1)); await gsap.to([...this.cast.map(a => a.view), this.titleBox], { y: (i: number) => (i < 5 ? H + 420 : -260), duration: 0.45, stagger: 0.03, ease: 'back.in(1.4)' });
      this.titleBox.visible = false; this.root.visible = true; this.cast.forEach(a => { a.view.visible = false; }); this.layout();
      const y = this.board.y, hy = this.host.view.y; this.host.view.y = hy + 420; sfx.whoosh(); this.logo.pop();
      await gsap.from(this.board, { y: y - 900, duration: 0.75, ease: 'bounce.out', onStart: () => { setTimeout(() => { sfx.stop(0); this.shake(9); this.swing(5); }, 270); } });
      gsap.to(this.host.view, { y: hy, duration: 0.55, ease: 'back.out(1.6)' });
    } else { this.root.visible = true; this.titleBox.visible = false; this.cast.forEach(a => { a.view.visible = false; }); }
  }
  boardRect() { const p = this.at(0, 0, -CW / 2 - 26, -CH / 2 - 30), s = this.base.s; return { x: p.x, y: p.y, w: (BW + 52) * s, h: (BH + 58) * s }; }
  /** Screen position of a cell. */
  at(r: number, y: number, dx = 0, dy = 0) { const { s, x, y: top } = this.base; return { x: x + (this.board.x + (r + 0.5) * CW + dx) * s, y: top + (this.board.y + (y + 0.5) * CH + dy) * s }; }

  /* ---------- spinning ---------- */
  mode(free: boolean) { this.reels.forEach((r, i) => r.useStrip((free ? this.cfg.strips_free : this.cfg.strips_base)[i])); this.world.night(free); sound.mixtape(free); this.host.dance = free ? 1 : 0; if (!free) this.badge.visible = false; }
  setBadge(now: number, total: number, mult: number) {
    this.badge.visible = true; this.badgeText.text = `Free spin ${now} of ${total}  ×${mult}`; this.badgeText.scale.set(1); this.badgeText.scale.set(Math.min(1, 264 / this.badgeText.width)); this.dots.clear(); const n = Math.min(total, 24), gap = Math.min(18, 250 / n);
    for (let i = 0; i < n; i++) this.dots.circle((i - (n - 1) / 2) * gap, 17, Math.min(6, gap * 0.38)).fill(i < now ? C.gold : 0x8d0b49); if (!this.calm) gsap.fromTo(this.badge.scale, { x: 1.14, y: 1.14 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(3)' });
  }
  spinning() { this.bulbMode = 'spin'; this.swing(-2.5); }
  settled() { this.bulbMode = 'idle'; }
  swing(v: number) { this.bells.forEach((b, i) => { b.v += v * (i ? -1 : 1); }); }
  landed(reel: number) { if (this.calm) return; this.swing(0.8 + reel * 0.25); gsap.killTweensOf(this.board.pivot); gsap.fromTo(this.board.pivot, { y: -5 }, { y: 0, duration: 0.3, ease: 'elastic.out(1.2,0.4)' }); for (const dx of [-34, 0, 34]) { const p = this.at(reel, 4, dx, 46); this.fx.burst(p.x, p.y, 2, 0xffd9a0, 110, 14); } }
  private landings: { end: () => void; anim: gsap.core.Animation }[] = [];
  /** A special symbol lands. */
  ring(reel: number, row: number, wild = false) {
    const s = this.reels[reel].cell(row), k = FIT / 288, p = this.at(reel, row); if (this.calm) return; this.fx.burst(p.x, p.y, wild ? 12 : 22, wild ? 0xff7ab8 : 0xffd34d, wild ? 220 : 340);
    const wave = new Graphics().circle(0, 0, 50).stroke({ width: 9, color: wild ? C.magenta : C.gold }); wave.position.set((reel + 0.5) * CW, (row + 0.5) * CH); this.pops.addChild(wave); gsap.to(wave.scale, { x: 2.2, y: 2.2, duration: 0.5, ease: 'power2.out' }); gsap.to(wave, { alpha: 0, duration: 0.5, onComplete: () => wave.destroy() });
    const id = wild ? 'WILD-LAND' : 'SCAT-LAND';
    if (ready(id)) { // play the drawn landing on top, then hand back to the reel
      const top = new Sprite(); top.position.set((reel + 0.5) * CW, (row + 0.5) * CH); this.pops.addChild(top); s.visible = false; const end = () => { if (!top.destroyed) top.destroy(); if (!s.destroyed) s.visible = true; }; this.landings.push({ end, anim: film(top, id, FIT, { then: end }) }); return;
    }
    gsap.fromTo(s.scale, { x: k * 1.5, y: k * 1.5 }, { x: k, y: k, duration: 0.7, ease: 'elastic.out(1,0.35)' }); gsap.fromTo(s, { rotation: -0.5 }, { rotation: 0, duration: 1, ease: 'elastic.out(1.2,0.25)' });
  }
  /** Glow on a reel that could still complete three earrings. Only used when two have really landed. */
  hot(reel: number | null) { this.hotReel = reel; this.heat.visible = reel !== null; if (reel !== null) this.heat.x = reel * CW; if (!this.calm) gsap.to(this.cam.scale, { x: reel === null ? 1 : 1.045, y: reel === null ? 1 : 1.045, duration: 0.4, ease: 'power2.out' }); }
  shake(px: number) { if (this.calm) return; const { width: W, height: H } = this.app.screen; gsap.killTweensOf(this.cam.position); gsap.fromTo(this.cam.position, { x: W / 2 + px, y: H / 2 - px * 0.6 }, { x: W / 2, y: H / 2, duration: 0.5, ease: 'elastic.out(1.6,0.18)' }); }
  react(pose: Pose, seconds = 2.5, who?: string) { this.host.play(pose, seconds, who); }
  say(text: string, seconds?: number) { if (!(this.tall && this.badge.visible)) this.host.say(text, seconds); }

  /* ---------- wins ---------- */
  private cellsOf(w: LineWin) { return this.cfg.paylines[w.line].slice(0, w.count).map((y, r) => [r, y - 1] as const); }
  /** Winners jump out of the reels and act. Everything else dims. */
  highlight(wins: LineWin[], scatters: boolean, grid: string[][], party: boolean, size = 1) {
    this.clearWins(); const lit = new Set<string>(); for (const w of wins) for (const c of this.cellsOf(w)) lit.add(c.join()); if (scatters) grid.forEach((c, r) => c.forEach((s, y) => s === 'SCAT' && lit.add(`${r},${y}`)));
    if (party) this.bulbMode = 'win';
    grid.forEach((col, r) => col.forEach((sym, y) => {
      const s = this.reels[r].cell(y); s.alpha = 0.28; if (!lit.has(`${r},${y}`)) return; s.alpha = 0;
      const box = new Container(), body = new Sprite(tex[sym]), glow = new Sprite(tex.glow); body.anchor.set(0.5); body.scale.set(FIT / 288); glow.anchor.set(0.5); glow.scale.set(1.25); glow.blendMode = 'add'; glow.tint = 0xffb52e; glow.alpha = party ? 0.75 : 0;
      box.position.set((r + 0.5) * CW, (y + 0.5) * CH); box.addChild(glow, body); this.pops.addChild(box); this.winners.set(`${r},${y}`, { box, r, y, sym });
      if (!this.calm) this.act(body, glow, sym, party, r * 0.06, size);
    }));
  }
  private act(s: Sprite, glow: Sprite, sym: string, party: boolean, delay: number, size: number) {
    const k = FIT / 288, go = (a: gsap.core.Animation) => this.anims.push(a);
    if (!party) { go(gsap.to(s.scale, { x: k * 1.07, y: k * 1.07, duration: 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' })); return; }
    go(gsap.fromTo(s.scale, { x: k * 0.7, y: k * 0.7 }, { x: k * 1.16, y: k * 1.16, duration: 0.5, delay, ease: 'back.out(3)' })); go(gsap.to(glow, { alpha: 0.35, duration: 0.45, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    // Registry-driven animation resolution with automatic fallback chain.
    const preferred = PEOPLE.includes(sym)
      ? (size >= 250 ? ['A12', 'A06', 'A05', 'A04', 'A11'] : size >= 15 ? ['A06', 'A05', 'A04', 'A11'] : size >= 5 ? ['A05', 'A04', 'A11'] : ['A04', 'A11'])
      : sym === 'SCAT' ? ['TRIGGER', 'LAND'] : sym === 'WILD' ? ['WIN', 'LAND'] : ['WIN'];
    const id = resolveAnimation(sym, preferred);
    if (id && ready(id)) {
      const poseId = PEOPLE.includes(sym) ? resolveAnimation(sym, ['A11', 'A04']) : null;
      const big = PEOPLE.includes(sym) ? FIT * 1.15 : FIT * 1.08;
      if (poseId) ready(poseId);
      still([s.scale]);
      const again = (): void => { if (s.destroyed) return; go(poseId && ready(poseId) ? film(s, poseId, big) : film(s, id, big, { then: again })); };
      go(film(s, id, big, { delay, then: again })); return;
    }
    const loop = (v: gsap.TweenVars, duration: number) => go(gsap.to(s, { ...v, duration, delay: delay + 0.35, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    if (PEOPLE.includes(sym)) {
      go(gsap.timeline({ repeat: -1, delay: delay + 0.2 }).to(s, { y: -11, duration: 0.15, ease: 'power2.out' }).to(s, { y: 0, duration: 0.18, ease: 'power2.in' }).to(s, { rotation: 0.09, duration: 0.14 }).to(s, { rotation: -0.09, duration: 0.2 }).to(s, { rotation: 0, duration: 0.14 }));
    } else if (sym === 'PHO') go(gsap.timeline({ repeat: -1, delay: delay + 0.3, repeatDelay: 0.35 }).fromTo(s, { rotation: -0.16 }, { rotation: 0.16, duration: 0.05, yoyo: true, repeat: 9 }).to(s, { rotation: 0, duration: 0.05 }));
    else if (sym === 'CAR') go(gsap.timeline({ repeat: -1, delay: delay + 0.3 }).to(s, { x: -7, rotation: -0.07, duration: 0.18 }).to(s, { x: 9, rotation: 0.05, duration: 0.14, ease: 'power3.in' }).to(s, { x: 0, rotation: 0, duration: 0.4, ease: 'elastic.out(1,0.4)' }));
    else if (sym === 'CAS') loop({ rotation: 0.35 }, 0.29);
    else if (sym === 'ROS') go(gsap.to(s, { rotation: 6.283, duration: 2.4, delay, repeat: -1, ease: 'none' }));
    else if (sym === 'SCAT') { s.anchor.set(0.5, 0.06); s.y = -48; s.rotation = -0.34; loop({ rotation: 0.34 }, 0.36); }
    else if (sym === 'WILD') go(gsap.to(s.scale, { x: -k * 1.16, duration: 0.5, delay: delay + 0.7, yoyo: true, repeat: -1, repeatDelay: 0.5, ease: 'sine.inOut' }));
    else loop({ y: -9 }, 0.24);
  }
  trace(wins: LineWin[], caption = '', animate = false) {
    const draw = (amount: number, head = false) => {
      const g = this.lines.clear();
      for (const w of wins) {
        const off = wins.length > 1 ? ((w.line % 5) - 2) * 4 : 0, p = this.cellsOf(w).map(([r, y]) => [(r + 0.5) * CW, (y + 0.5) * CH + off]), upto = amount * (p.length - 1), path: number[][] = [p[0]];
        for (let i = 1; i < p.length; i++) { const k = Math.min(1, upto - (i - 1)); if (k <= 0) break; path.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]); }
        for (const [width, color] of [[20, C.deepGold], [13, C.gold], [5, 0xffffff]]) { g.moveTo(path[0][0], path[0][1]); for (const [x, y] of path.slice(1)) g.lineTo(x, y); g.stroke({ width, color, join: 'round', cap: 'round' }); }
        if (head) { const [x, y] = path.at(-1)!, q = this.at(0, 0, x - CW / 2, y - CH / 2); this.fx.burst(q.x, q.y, 1, 0xfff0a0, 120, 24); }
      }
    };
    gsap.killTweensOf(this.lines); if (animate && !this.calm && wins.length) { const o = { a: 0 }; this.anims.push(gsap.to(o, { a: 1, duration: 0.45, ease: 'power1.inOut', onUpdate: () => draw(o.a, wins.length < 6) })); } else draw(1);
    this.captionText.text = caption; const cw = this.captionText.width + 44; this.captionBack.clear().roundRect(-cw / 2, -22, cw, 44, 22).fill(C.gold).stroke({ color: C.night, width: 5 }); this.caption.visible = !!caption;
  }
  only(w: LineWin | null) { const lit = new Set(w ? this.cellsOf(w).map(c => c.join()) : []); for (const [key, v] of this.winners) { const on = w ? lit.has(key) : v.sym === 'SCAT'; v.box.visible = on; this.reels[v.r].cell(v.y).alpha = on ? 0 : 0.28; } }
  clearWins() { for (const l of this.landings) { l.anim.kill(); l.end(); } this.landings = []; this.anims.forEach(a => a.kill()); this.anims = []; for (const v of this.winners.values()) v.box.destroy({ children: true }); this.winners.clear(); this.lines.clear(); this.caption.visible = false; this.bulbMode = 'idle'; for (const r of this.reels) r.reset(); }
  coins(n: number, landed: () => void) { const b = document.getElementById('win')!.getBoundingClientRect(), from = [...this.winners.values()].map(v => this.at(v.r, v.y)); if (from.length) this.fx.collect(from, { x: b.left + b.width / 2, y: b.top + b.height / 2 }, n, landed); }
  petals(n: number) { this.fx.petals(this.app.screen.width, n); }
  fountain(n: number, kinds?: string[]) { const { width: W, height: H } = this.app.screen; for (const x of [0.18, 0.82]) this.fx.fountain(W * x, H + 10, n / 2, H, kinds); }

  /** Multiplier stamp: slams onto the board. */
  async stamp(text: string) {
    const a = new WordArt(text, 190); a.position.set(BW / 2, BH / 2); a.rotation = -0.14; this.board.addChild(a); sfx.stamp();
    if (!this.calm) { gsap.from(a.scale, { x: 3.4, y: 3.4, duration: 0.17, ease: 'power3.in', onComplete: () => { this.shake(10); const p = this.at(2, 2, CW / 2); this.fx.burst(p.x, p.y, 30, 0xffe08a, 620, 34); } }); gsap.to(a, { alpha: 0, y: BH / 2 - 60, duration: 0.25, delay: 0.62 }); }
    await new Promise(r => setTimeout(r, 880)); a.free();
  }
  /** Full-screen moment with dancing cast, turning rays and a live counter. */
  show(title: string, people: string[], amount: string, level = 0): Show {
    const box = new Container(), dim = new Graphics(), mid = new Container(), rays = new Graphics(), glow = new Sprite(tex.glow); let word = new WordArt(title, 128, 16), lv = level; const sum = label(amount, 84, C.cream, C.night, 18); sum.anchor.set(0.5); sum.y = 196;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; rays.poly([0, 0, Math.cos(a) * 1300, Math.sin(a) * 1300, Math.cos(a + 0.22) * 1300, Math.sin(a + 0.22) * 1300]).fill({ color: i % 2 ? 0xff5fb0 : 0xffc933, alpha: 0.3 }); } rays.y = -60; glow.anchor.set(0.5); glow.scale.set(6); glow.tint = 0xffb52e; glow.blendMode = 'add'; glow.alpha = 0.55; glow.y = -60;
    const acts = people.map((p, i) => { const a = new Actor(p, undefined, i * 0.25); a.calm = this.calm; a.dance = 2.4; const n = people.length, f = i - (n - 1) / 2; a.view.position.set(f * 175, 64 + Math.abs(f) * 14); a.view.scale.set(n > 1 ? 0.84 : 1.12); return a; });
    acts.sort((a, b) => Math.abs(b.view.x) - Math.abs(a.view.x)); word.y = 88; mid.addChild(rays, glow, ...acts.map(a => a.view), word, sum); box.addChild(dim, mid); this.app.stage.addChildAt(box, this.app.stage.getChildIndex(this.fx.view));
    const fit = () => { const { width: W, height: H } = this.app.screen; dim.clear().rect(0, 0, W, H).fill({ color: 0x12062f, alpha: 0.78 }); mid.position.set(W / 2, H * 0.44); mid.scale.set(Math.min(1.25, W / Math.max(620, word.span + 60), H / 740)); }; fit(); this.shows.push(fit);
    const P: Pose[] = ['laugh', 'yes', 'happy', 'laugh', 'wink']; let n = 0; const cheer = () => acts.forEach((a, i) => a.play(P[(n + i) % P.length], 9)); cheer(); const clock = setInterval(() => { n++; cheer(); }, 850);
    const tick = () => { const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000); for (const a of acts) a.tick(dt); if (!this.calm) { rays.rotation += dt * 0.35; word.wave(sound.beat(), 12); } }; this.app.ticker.add(tick);
    if (!this.calm) { word.pop(); gsap.from(dim, { alpha: 0, duration: 0.2 }); gsap.from(acts.map(a => a.view), { y: 560, duration: 0.55, stagger: 0.07, ease: 'back.out(1.6)' }); gsap.from(sum.scale, { x: 0, y: 0, duration: 0.4, delay: 0.3, ease: 'back.out(2)' }); }
    return {
      set: a => { sum.text = a; },
      title: (t, l) => { if (l <= lv) return; lv = l; const i = mid.getChildIndex(word); word.free(); word = new WordArt(t, 128, 16); word.y = 88; mid.addChildAt(word, i); fit(); sfx.tier(); if (!this.calm) { word.pop(); gsap.fromTo(mid, { rotation: 0.05 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1.4,0.3)' }); const { width: W, height: H } = this.app.screen; this.fx.burst(W / 2, H * 0.45, 46, 0xffe08a, 900, 44); } },
      close: () => { clearInterval(clock); this.app.ticker.remove(tick); this.shows = this.shows.filter(x => x !== fit); const end = () => { for (const a of acts) a.dispose(); still([dim, sum.scale, mid, box]); word.free(); box.destroy({ children: true }); }; if (this.calm) end(); else gsap.to(box, { alpha: 0, duration: 0.22, onComplete: end }); },
    };
  }
  /** The mixtape goes into the deck and night falls. */
  tape(title: string, sub: string, who: string, wait: (ms: number) => Promise<void>, flip: () => void) {
    const box = new Container(), dim = new Graphics(), t = new Container(), g = new Graphics(), spools: Graphics[] = [];
    g.roundRect(-270, -165, 540, 338, 30).fill(0x0c0427).roundRect(-270, -172, 540, 336, 30).fill(0x2e2b3d).roundRect(-262, -166, 524, 12, 8).fill({ color: 0xffffff, alpha: 0.2 }).roundRect(-232, -142, 464, 214, 18).fill(C.cream).rect(-232, -58, 464, 26).fill(C.magenta).rect(-232, -32, 464, 20).fill(C.orange).rect(-232, -12, 464, 14).fill(C.gold).roundRect(-150, -50, 300, 96, 48).fill(0x1a1726).roundRect(-52, -34, 104, 64, 8).fill(0x4a3a2c).poly([-150, 164, -122, 92, 122, 92, 150, 164]).fill(0x1f1c2c);
    for (const [x, y] of [[-240, -142], [240, -142], [-240, 138], [240, 138]]) g.circle(x, y, 8).fill(0x8f8aa5); t.addChild(g);
    for (const x of [-100, 100]) { const s = new Graphics().circle(0, 0, 38).fill(0xffffff); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; s.poly([Math.cos(a - 0.2) * 16, Math.sin(a - 0.2) * 16, Math.cos(a - 0.12) * 29, Math.sin(a - 0.12) * 29, Math.cos(a + 0.12) * 29, Math.sin(a + 0.12) * 29, Math.cos(a + 0.2) * 16, Math.sin(a + 0.2) * 16]).fill(0x1a1726); } s.circle(0, 0, 17).fill(0x1a1726); s.position.set(x, -2); t.addChild(s); spools.push(s); }
    const a = label(title, 46, 0x3b1027, 0x3b1027, 0), b = label(sub, 30, C.cream, C.night, 6); a.anchor.set(0.5); b.anchor.set(0.5); a.position.set(0, -101); b.position.set(0, 126); t.addChild(a, b);
    const face = new Actor(who); face.calm = this.calm; face.dance = 2; face.play('yes', 9); face.view.position.set(0, -165); face.view.scale.set(0.8); t.addChildAt(face.view, 0);
    box.addChild(dim, t); this.app.stage.addChildAt(box, this.app.stage.getChildIndex(this.fx.view));
    const fit = () => { const { width: W, height: H } = this.app.screen; dim.clear().rect(0, 0, W, H).fill({ color: 0x12062f, alpha: 0.7 }); const room = H - (document.getElementById('hud')?.offsetHeight ?? 96) - 34, k = Math.min(1.1, W / 600, room / 610); t.position.set(W / 2, room / 2 + 130 * k); t.scale.set(k); }; fit(); this.shows.push(fit);
    const tick = () => { const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000); face.tick(dt); if (!this.calm) for (const s of spools) s.rotation += dt * 4.5; }; this.app.ticker.add(tick);
    return (async () => {
      const k = t.scale.x; if (!this.calm) { gsap.from(t, { y: -500, rotation: -0.6, duration: 0.7, ease: 'back.out(1.2)' }); gsap.from(dim, { alpha: 0, duration: 0.3 }); }
      await wait(700); sfx.tape(); this.shake(8); await wait(1500);
      if (!this.calm) { gsap.to(t.scale, { x: k * 0.25, y: k * 0.25, duration: 0.35, ease: 'power2.in' }); gsap.to(t, { y: this.app.screen.height + 120, duration: 0.35, ease: 'power2.in' }); await wait(340); }
      sfx.tape(); flip(); this.shake(14); this.app.ticker.remove(tick); this.shows = this.shows.filter(x => x !== fit); still([t, t.scale, dim]); face.dispose(); box.destroy({ children: true });
    })();
  }
}
