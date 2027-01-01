import { gsap } from 'gsap';
import { Application, Container, Graphics, NineSliceSprite, Sprite, Text } from 'pixi.js';
import { ROWS } from '../../shared/engine.ts';
import type { GameConfig, LineWin } from '../../shared/types.ts';
import { Actor } from './actor.ts';
import { C, FONT, letters, loadArt, PEOPLE, still, tex, type Pose } from './art.ts';
import { Fx } from './fx.ts';
import { CH, CW, FIT, Reel, setCell } from './reel.ts';
import { film, preload, ready, resolveAnimation } from './sheets.ts';
import { sfx, sound } from './sound.ts';
import { World } from './world.ts';

const BW = CW * 6; let BH = CH * ROWS;
/** The cabinet picture is 2 px per board pixel; U turns board pixels into reel units. WIN is the reel opening on the board. */
const WIN = { x: 93, y: 200, w: 820, h: 571 }, U = BW / WIN.w, CAB = { w: 992, h: 1000, tall: 806 };
const label = (text: string, size: number, fill: number = C.cream, stroke = C.night, width = 10) => new Text({ text, style: { fontFamily: FONT, fontWeight: '800', fontSize: size, fill, stroke: { color: stroke, width, join: 'round' }, align: 'center', padding: 12 } });

/** Balloon lettering where every letter can move by itself. Pink bases always stay behind all the golden fronts. */
class WordArt extends Container {
  letters: Container[] = []; private bases: Container[] = [];
  constructor(text: string, size: number, arch = 0) {
    super(); let x = 0; const k = size / letters.size, back = new Container(), front = new Container(); this.addChild(back, front);
    for (const ch of text.replace('’', "'").toUpperCase()) {
      const g = letters.chars[ch]; if (!g) { x += size * 0.3; continue; }
      const w = g[2] * size + size * 0.065, pair = (['back', 'front'] as const).map(side => { const box = new Container(), s = new Sprite(tex[`${side}:${ch}`]); s.anchor.set(0.5, 0.52); s.scale.set(k); box.addChild(s); box.x = x + w / 2; return box; });
      back.addChild(pair[0]); front.addChild(pair[1]); this.bases.push(pair[0]); this.letters.push(pair[1]); x += w;
    }
    for (const l of this.letters) { l.x -= x / 2; const q = l.x / (x / 2 || 1); l.y = arch * q * q; l.rotation = arch * q * 0.0045; }
    this.width_ = x; this.sync(); this.onRender = () => this.sync();
  }
  private width_ = 1;
  private sync() { this.letters.forEach((l, i) => { const b = this.bases[i]; b.position.copyFrom(l.position); b.scale.copyFrom(l.scale); b.pivot.copyFrom(l.pivot); b.rotation = l.rotation; }); }
  get span() { return this.width_; }
  pop() { this.letters.forEach((l, i) => gsap.from(l.scale, { x: 0, y: 0, duration: 0.55, delay: i * 0.045, ease: 'back.out(2.6)' })); }
  wave(beat: number, h: number) { this.letters.forEach((l, i) => { l.pivot.y = Math.max(0, Math.sin(beat * Math.PI - i * 0.5)) * h; }); }
  free() { this.onRender = null; still([this, this.scale, ...this.letters.map(l => l.scale)]); this.destroy({ children: true }); }
}
/** A live amount in the same lettering. Falls back to plain text for sentences. */
class Amount extends Container {
  private pool: [Sprite, Sprite][] = []; private back = new Container(); private front = new Container(); private words = label('', 50, C.cream, C.night, 12);
  constructor(text: string, private size: number) { super(); this.words.anchor.set(0.5); this.addChild(this.back, this.front, this.words); this.set(text); }
  set(text: string) {
    const drawn = /^[+\d,×]+$/.test(text); this.words.text = drawn ? '' : text; const k = this.size / letters.size, chars = drawn ? [...text] : []; let x = 0;
    while (this.pool.length < chars.length) { const p: [Sprite, Sprite] = [new Sprite(), new Sprite()]; for (const s of p) { s.anchor.set(0.5, 0.52); s.scale.set(k); } this.back.addChild(p[0]); this.front.addChild(p[1]); this.pool.push(p); }
    this.pool.forEach((p, i) => { const ch = chars[i]; p[0].visible = p[1].visible = !!ch; if (!ch) return; const w = (/\d/.test(ch) ? letters.chars['0'][2] : letters.chars[ch][2]) * this.size * 1.04; p[0].texture = tex[`back:${ch}`]; p[1].texture = tex[`front:${ch}`]; p[0].x = p[1].x = x + w / 2; x += w; });
    this.back.x = this.front.x = -x / 2;
  }
}
interface Winner { box: Container; r: number; y: number; sym: string }
export interface Show { set(amount: string): void; title(t: string, level: number): void; close(): void }

export class Scene {
  app = new Application();
  reels: Reel[] = []; fx = new Fx(); host!: Actor; world!: World;
  private _calm = false; private cfg!: GameConfig;
  private cam = new Container(); private root = new Container(); private board = new Container(); private lines = new Graphics(); private heat = new Sprite(); private pops = new Container(); private caption = new Container(); private captionText = label('', 27, 0x5a0230, C.gold, 1); private captionBack = new Graphics();
  private bulbs: { glow: Sprite; i: number; side: number; at: number }[] = []; private bulbMode: 'idle' | 'spin' | 'win' = 'idle'; private twinkles: { s: Sprite; life: number }[] = []; private strip = new Container(); private glass = new Graphics(); private bars = new Graphics(); private shade = new Sprite(); private cabinet = new Sprite(); private cabinetTall!: NineSliceSprite;
  private badge = new Container(); private badgeText = label('', 27, C.cream, C.night, 5); private dots = new Graphics(); private cameo!: Actor; private cameoIn = 14; private cameoRoom = false;
  private titleBox = new Container(); private titleLogo!: Sprite; private hud = document.getElementById('hud')!; private follow = ''; private cast: Actor[] = []; private castBox = new Container(); private shows: (() => void)[] = [];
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
    this.buildBoard();
    const plate = new NineSliceSprite({ texture: tex.capsule, leftWidth: 84, rightWidth: 84, topHeight: 80, bottomHeight: 84 }); plate.width = 640; plate.height = 190; plate.scale.set(0.5); plate.position.set(-160, -49);
    this.badge.addChild(plate, this.badgeText, this.dots); this.badgeText.anchor.set(0.5); this.badgeText.y = -14; this.badge.visible = false;
    this.root.addChild(this.cameo.view, this.host.view, this.board, this.badge);
    this.titleLogo = new Sprite(tex.logo); this.titleLogo.anchor.set(0.5); this.titleLogo.scale.set(0.5); const halo = new Sprite(tex.glow); halo.anchor.set(0.5); halo.scale.set(9, 4.6); halo.tint = 0xff2f9a; halo.blendMode = 'add'; halo.alpha = 0.3; this.titleBox.addChild(halo, this.earring(-262, 66, 0.42), this.earring(262, 66, 0.42), this.titleLogo);
    this.cast = ['MOT', 'CUR', 'HER', 'FLO', 'FAT'].map((w, i) => new Actor(w, undefined, i * 0.25)); this.cast.forEach(a => { a.dance = 1.6; });
    this.cam.addChild(this.root); this.app.stage.addChild(this.world.view, this.cam, this.titleBox, this.castBox, this.fx.view); this.castBox.sortableChildren = true; this.castBox.addChild(...this.cast.map(a => a.view));
    preload(['SCAT-LAND', 'SCAT-TRIGGER', 'WILD-LAND', 'WILD-WIN', ...['A04', 'A05', 'A11', 'A06', 'A01'].flatMap(c => PEOPLE.map(p => `${p}-${c}`))]);
    this.root.visible = false; this.app.renderer.on('resize', () => this.layout()); this.layout();
    this.app.ticker.add(t => this.tick(Math.min(0.05, t.deltaMS / 1000)));
  }
  private hung: Sprite[] = [];
  private earring(x: number, y: number, k: number) { const s = new Sprite(tex.SCAT); s.anchor.set(0.5, 0.06); s.scale.set(k); s.position.set(x, y); this.hung.push(s); return s; }

  /** Reels sit behind the cabinet, which is one picture with an opening. */
  private buildBoard() {
    this.cabinet.texture = tex.cabinet; this.cabinet.scale.set(U / 2); this.cabinet.position.set(-WIN.x * U, -WIN.y * U);
    this.cabinetTall = new NineSliceSprite({ texture: tex.cabinet_tall, leftWidth: 400, rightWidth: 400, topHeight: 760, bottomHeight: 360 }); this.cabinetTall.scale.set(U / 2); this.cabinetTall.position.copyFrom(this.cabinet.position);
    this.heat.texture = tex.column; this.heat.width = CW; this.heat.tint = C.gold; this.heat.blendMode = 'add'; this.heat.visible = false; this.strip.addChild(this.lines, this.heat);
    for (let r = 0; r < 6; r++) { const reel = new Reel(this.cfg.strips_base[r]); reel.view.x = r * CW; this.reels.push(reel); this.strip.addChild(reel.view); }
    this.shade.texture = tex.shade; this.shade.alpha = 0.55; this.board.addChild(this.glass, this.strip, this.shade, this.bars, this.cabinet, this.cabinetTall);
    for (const side of [0, 1]) for (let i = 0; i < 9; i++) { const glow = new Sprite(tex.glow); glow.anchor.set(0.5); glow.blendMode = 'add'; glow.tint = i % 3 ? 0xffc933 : 0xff5fb0; this.board.addChild(glow); this.bulbs.push({ glow, i, side, at: i / 8 }); }
    for (let i = 0; i < 4; i++) { const t = new Sprite(tex.spark); t.anchor.set(0.5); t.blendMode = 'add'; t.visible = false; this.board.addChild(t); this.twinkles.push({ s: t, life: -i * 0.7 }); }
    this.captionText.anchor.set(0.5); this.caption.addChild(this.captionBack, this.captionText); this.caption.visible = false; this.board.addChild(this.pops, this.caption);
  }
  /** Redraws everything whose size depends on the row height. */
  private shape(tall: boolean) {
    setCell(tall ? 112 : WIN.h * U / ROWS, tall ? 117 : 101); BH = CH * ROWS; for (const r of this.reels) r.resize();
    const g = this.glass.clear().rect(-10, -14, BW + 20, BH + 26).fill(C.navy); for (let r = 0; r < 6; r++) g.rect(r * CW, -14, CW, BH + 26).fill(r % 2 ? 0x0b1048 : 0x080b38).rect(r * CW + 10, -14, CW - 20, BH + 26).fill({ color: 0x2a3cae, alpha: 0.1 }).rect(r * CW + 26, -14, CW - 52, BH + 26).fill({ color: 0x3a50d0, alpha: 0.1 });
    this.bars.clear(); for (let r = 1; r < 6; r++) this.bars.rect(r * CW - 3, -10, 6, BH + 20).fill({ color: 0x1d4dff, alpha: 0.18 }).rect(r * CW - 1, -10, 2, BH + 20).fill({ color: 0x4b86ff, alpha: 0.75 });
    this.shade.width = BW; this.shade.height = BH; this.heat.height = BH; const extra = BH - WIN.h * U; this.cabinet.visible = !tall; this.cabinetTall.visible = tall; this.cabinetTall.width = CAB.w * 2; this.cabinetTall.height = (CAB.tall + extra / U) * 2;
    for (const b of this.bulbs) b.glow.position.set(((b.side ? 947 : 50) - WIN.x) * U, (178 * U) + b.at * (258 * U + extra)); this.caption.position.set(tall ? BW / 2 : BW * 0.25, BH + 8);
    return tall ? CAB.tall * U + extra : CAB.h * U;
  }

  /** Places everything. Publishes the cabinet's place to the page so the buttons line up with it. */
  layout() {
    const { width: W, height: H } = this.app.screen, tall = (this.tall = W < H * 1.2), ch = this.shape(tall), cw = CAB.w * U, css = document.documentElement.style; document.body.classList.toggle('tall', tall); document.body.classList.toggle('slim', !tall && W < H * 1.52);
    const hud = tall ? this.hud.offsetHeight || 170 : 0, top = tall ? 62 : 4, room = H - top - hud - (tall ? 4 : 6), s = tall ? Math.min((W - 4) / cw, (room - 120) / ch) : Math.min(room / ch, (W * 0.74) / cw);
    const left = (W - cw * s) / 2, y = tall ? top + room - ch * s : top + (room - ch * s) / 2, side = left / s, px = s * U;
    this.base = { s, x: 0, y: 0 }; this.root.scale.set(s); this.root.position.set(0, 0); this.cam.pivot.set(W / 2, H / 2); this.cam.position.set(W / 2, H / 2); this.cam.scale.set(1);
    this.board.position.set(left / s + WIN.x * U, y / s + WIN.y * U); this.world.resize(W, H, y + ch * s);
    for (const [k, v] of [['--cx', left + 'px'], ['--cy', y + 'px'], ['--k', px + 'px'], ['--side', left + 'px']]) css.setProperty(k, v); this.follow = '';
    if (tall) { const space = y - top; this.host.view.position.set((W * 0.5) / s, (y + 26 * px) / s); this.host.view.scale.set(Math.min(1.05 / s, (space - 44) / 318 / s)); this.host.flip = 1; this.badge.position.set((W * 0.5) / s, (top + 30) / s); this.badge.scale.set(Math.min(1, (W * 0.66) / 330) / s); }
    else { this.host.view.position.set(side / 2, (H - 8) / s); this.host.view.scale.set(Math.min((left * 0.93) / 300, (H * 0.46) / 300) / s); this.host.flip = -1; this.badge.position.set((W - left / 2) / s, (H * 0.3) / s); this.badge.scale.set(Math.min(1.1, (left - 14) / 322) / s); }
    this.cameoRoom = !tall && left > 170; this.cameo.view.scale.set(0.8);
    const k = tall ? Math.min((W * 0.96) / 600, (H * 0.34) / 250) : Math.min((W * 0.6) / 600, (H * 0.4) / 230); this.titleBox.position.set(W / 2, tall ? H * 0.22 : H * 0.235); this.titleBox.scale.set(k);
    // Wide screens: one line below the Play button band. Tall screens: a family photo in three rows, standing above the Play button.
    const aw = tall ? Math.min(W * 0.52, H * 0.27) : Math.min(W / 4.2, H * 0.34, 330);
    this.cast.forEach((a, i) => { const d = Math.abs(i - 2); a.view.zIndex = 5 - d; if (tall) { a.view.position.set(W / 2 + (i - 2) * aw * (d === 2 ? 0.27 : 0.5), H - 138 - [0, 0.3, 0.86][d] * aw); a.view.scale.set((aw / 320) * [1.1, 1, 0.9][d]); } else { a.view.position.set(W / 2 + (i - 2) * Math.min(W / 5.1, aw * 0.84), H - 6); a.view.scale.set((aw / 320) * [1.22, 1.05, 0.95][d]); } });
    for (const c of this.shows) c();
    dispatchEvent(new Event('stagelayout'));
  }
  /** On wide screens the buttons are part of the cabinet, so they move with it. */
  private pin() {
    const { width: W, height: H } = this.app.screen, c = this.cam, t = this.tall ? 'none' : `translate(${(c.position.x - W / 2).toFixed(1)}px,${(c.position.y - H / 2).toFixed(1)}px) scale(${c.scale.x.toFixed(4)})`; if (t !== this.follow) { this.follow = t; this.hud.style.transform = t; }
  }
  private tick(dt: number) {
    const H = this.app.screen.height, beat = sound.beat(); this.t += dt; for (const r of this.reels) r.tick(dt);
    this.world.tick(dt, beat); this.fx.tick(dt, H); this.host.tick(dt); if (this.cameo.view.visible) this.cameo.tick(dt); if (this.titleBox.visible) { for (const a of this.cast) a.tick(dt); if (!this.calm) { this.titleLogo.y = -Math.abs(Math.sin(beat * Math.PI)) * 5; this.titleLogo.rotation = Math.sin(beat * Math.PI * 0.5) * 0.012; } }
    if (this.root.visible) this.pin();
    for (const b of this.bulbs) {
      const a = this.calm ? 0.6 : this.bulbMode === 'spin' ? Math.max(0.12, Math.sin(b.i * 0.42 - this.t * 11)) : this.bulbMode === 'win' ? 0.5 + 0.5 * Math.sin(b.i * Math.PI + this.t * 9) : 0.28 + 0.6 * Math.max(0, Math.sin(b.i * 0.38 - this.t * 2.2)) ** 2;
b.glow.alpha = a * 0.75; b.glow.scale.set(0.5 + a * 0.3, 0.7 + a * 0.5);
    }
    if (this.calm) return;
    for (const t of this.twinkles) { if ((t.life -= dt) < -1.2) { t.life = 0.7; t.s.position.set((240 + Math.random() * 550 - WIN.x) * U, (30 + Math.random() * 130 - WIN.y) * U); } t.s.visible = t.life > 0; const q = Math.sin((Math.max(0, t.life) / 0.7) * Math.PI); t.s.scale.set(q * 0.95); t.s.rotation = t.life * 1.5; }
    this.hung.forEach((s, i) => { s.rotation = Math.sin(beat * Math.PI + i) * 0.16; });
    if (this.hotReel !== null) { this.heat.alpha = 0.55 + 0.35 * Math.sin(this.t * 10); if (Math.random() < 0.6) { const p = this.at(this.hotReel, 4, Math.random() * CW - CW / 2, 40); this.fx.ember(p.x, p.y); } }
    if (this.cameoRoom && !this.badge.visible && this.root.visible && !this.titleBox.visible && !this.shows.length && (this.cameoIn -= dt) < 0) this.peek();
  }
  /** Someone leans out from behind the reels for a look. */
  private peek() {
    this.cameoIn = 16 + Math.random() * 14; const who = PEOPLE.filter(p => p !== this.host.who)[Math.floor(Math.random() * 4)], v = this.cameo.view, edge = this.board.x + BW + 10, out = edge + 125;
    v.visible = true; v.y = this.board.y + 220 + Math.random() * 110; v.x = edge - 110; v.rotation = 0; this.cameo.play((['glance', 'think', 'smug', 'wow'] as Pose[])[Math.floor(Math.random() * 4)], 3, who);
    gsap.timeline().to(v, { x: out, rotation: 0.16, duration: 0.5, ease: 'back.out(1.5)' }, 0.2).to(v, { x: edge - 110, rotation: 0, duration: 0.3, ease: 'power2.in' }, 3).add(() => { v.visible = false; });
  }

  /* ---------- title and entrance ---------- */
  title() { this.titleBox.visible = true; this.root.visible = false; this.cast.forEach((a, i) => { a.view.visible = true; a.play((['happy', 'smug', 'yes', 'cool', 'grump'] as Pose[])[i], 2); }); if (!this.calm) { gsap.from(this.titleBox.scale, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,0.55)' }); gsap.from(this.cast.map(a => a.view), { y: this.app.screen.height + 360, duration: 0.7, stagger: 0.09, ease: 'back.out(1.3)', delay: 0.25 }); } }
  cheer() { this.cast.forEach((a, i) => { if (Math.random() < 0.4) a.play((['laugh', 'happy', 'wink', 'yes'] as Pose[])[(i + Math.floor(this.t)) % 4], 1.5); }); }
  async enter() {
    const H = this.app.screen.height;
    if (!this.calm) {
      this.cast.forEach(a => a.play('yes', 1)); await gsap.to([...this.cast.map(a => a.view), this.titleBox], { y: (i: number) => (i < 5 ? H + 420 : -H * 0.4), duration: 0.45, stagger: 0.03, ease: 'back.in(1.4)' });
      this.titleBox.visible = false; this.root.visible = true; this.cast.forEach(a => { a.view.visible = false; }); this.layout();
      const y = this.board.y, hy = this.host.view.y; this.host.view.y = hy + 420; sfx.whoosh();
      await gsap.from(this.board, { y: y - 1300, duration: 0.8, ease: 'bounce.out', onStart: () => { setTimeout(() => { sfx.stop(0); this.shake(9); }, 270); } });
      gsap.to(this.host.view, { y: hy, duration: 0.55, ease: 'back.out(1.6)' });
    } else { this.root.visible = true; this.titleBox.visible = false; this.cast.forEach(a => { a.view.visible = false; }); }
  }
  boardRect() { const p = this.at(0, 0, -CW / 2 - 6, -CH / 2 - 6), s = this.base.s; return { x: p.x, y: p.y, w: (BW + 12) * s, h: (BH + 12) * s }; }
  /** Screen position of a cell. */
  at(r: number, y: number, dx = 0, dy = 0) { const { s, x, y: top } = this.base; return { x: x + (this.board.x + (r + 0.5) * CW + dx) * s, y: top + (this.board.y + (y + 0.5) * CH + dy) * s }; }

  /* ---------- spinning ---------- */
  mode(free: boolean) { this.reels.forEach((r, i) => r.useStrip((free ? this.cfg.strips_free : this.cfg.strips_base)[i])); this.world.night(free); sound.mixtape(free); this.host.dance = free ? 1 : 0; if (!free) this.badge.visible = false; }
  setBadge(now: number, total: number, mult: number) {
    this.badge.visible = true; this.badgeText.text = `Free spin ${now} of ${total}  ×${mult}`; this.badgeText.scale.set(1); this.badgeText.scale.set(Math.min(1, 258 / this.badgeText.width)); this.dots.clear(); const n = Math.min(total, 24), gap = Math.min(18, 250 / n);
    for (let i = 0; i < n; i++) this.dots.circle((i - (n - 1) / 2) * gap, 17, Math.min(6, gap * 0.38)).fill(i < now ? C.gold : 0x4a0127); if (!this.calm) gsap.fromTo(this.badgeText, { y: -22 }, { y: -14, duration: 0.4, ease: 'back.out(3)' });
  }
  spinning() { this.bulbMode = 'spin'; }
  settled() { this.bulbMode = 'idle'; }
  landed(reel: number) { if (this.calm) return; gsap.killTweensOf(this.strip.pivot); gsap.fromTo(this.strip.pivot, { y: -5 }, { y: 0, duration: 0.3, ease: 'elastic.out(1.2,0.4)' }); for (const dx of [-34, 0, 34]) { const p = this.at(reel, 4, dx, 46); this.fx.burst(p.x, p.y, 2, 0xffd9a0, 110, 14); } }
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
  hot(reel: number | null) { this.hotReel = reel; this.heat.visible = reel !== null; if (reel !== null) this.heat.x = reel * CW; if (!this.calm) gsap.to(this.cam.scale, { x: reel === null ? 1 : this.tall ? 1.04 : 1.012, y: reel === null ? 1 : this.tall ? 1.04 : 1.012, duration: 0.4, ease: 'power2.out' }); }
  shake(px: number) { if (this.calm) return; const { width: W, height: H } = this.app.screen; gsap.killTweensOf(this.cam.position); gsap.fromTo(this.cam.position, { x: W / 2 + px, y: H / 2 - px * 0.6 }, { x: W / 2, y: H / 2, duration: 0.5, ease: 'elastic.out(1.6,0.18)' }); }
  react(pose: Pose, seconds = 2.5, who?: string) { this.host.play(pose, seconds, who); }
  say(text: string, seconds?: number) { if (!(this.tall && this.badge.visible) && !document.body.classList.contains('slim')) this.host.say(text, seconds); }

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
    this.captionText.text = caption; const cw = this.captionText.width + 44; this.captionBack.clear().roundRect(-cw / 2, -22, cw, 44, 22).fill(C.gold).stroke({ color: 0xffffff, width: 3 }).roundRect(-cw / 2 + 8, -17, cw - 16, 12, 6).fill({ color: 0xffffff, alpha: 0.35 }); this.caption.visible = !!caption;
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
    const box = new Container(), dim = new Graphics(), mid = new Container(), rays = new Graphics(), glow = new Sprite(tex.glow); let word = new WordArt(title, 118, 16), lv = level; const sum = new Amount(amount, 104); sum.y = 222;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; rays.poly([0, 0, Math.cos(a) * 1300, Math.sin(a) * 1300, Math.cos(a + 0.22) * 1300, Math.sin(a + 0.22) * 1300]).fill({ color: i % 2 ? 0xff5fb0 : 0xffc933, alpha: 0.3 }); } rays.y = -60; glow.anchor.set(0.5); glow.scale.set(6); glow.tint = 0xffb52e; glow.blendMode = 'add'; glow.alpha = 0.55; glow.y = -60;
    const acts = people.map((p, i) => { const a = new Actor(p, undefined, i * 0.25); a.calm = this.calm; a.dance = 2.4; const n = people.length, f = i - (n - 1) / 2; a.view.position.set(f * 175, 64 + Math.abs(f) * 14); a.view.scale.set(n > 1 ? 0.84 : 1.12); return a; });
    acts.sort((a, b) => Math.abs(b.view.x) - Math.abs(a.view.x)); word.y = 88; mid.addChild(rays, glow, ...acts.map(a => a.view), word, sum); box.addChild(dim, mid); this.app.stage.addChildAt(box, this.app.stage.getChildIndex(this.fx.view));
    const fit = () => { const { width: W, height: H } = this.app.screen; dim.clear().rect(0, 0, W, H).fill({ color: 0x12062f, alpha: 0.78 }); const room = this.tall ? H - this.hud.offsetHeight : this.at(0, ROWS - 1, 0, CH / 2).y - 6, k = Math.min(1.25, (W - 12) / Math.max(620, word.span + 90), room / 640); mid.scale.set(k); mid.position.set(W / 2, (this.tall ? (room - 640 * k) / 2 : 0) + 345 * k); }; fit(); this.shows.push(fit);
    const P: Pose[] = ['laugh', 'yes', 'happy', 'laugh', 'wink']; let n = 0; const cheer = () => acts.forEach((a, i) => a.play(P[(n + i) % P.length], 9)); cheer(); const clock = setInterval(() => { n++; cheer(); }, 850);
    const tick = () => { const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000); for (const a of acts) a.tick(dt); if (!this.calm) { rays.rotation += dt * 0.35; word.wave(sound.beat(), 12); } }; this.app.ticker.add(tick);
    if (!this.calm) { word.pop(); gsap.from(dim, { alpha: 0, duration: 0.2 }); gsap.from(acts.map(a => a.view), { y: 560, duration: 0.55, stagger: 0.07, ease: 'back.out(1.6)' }); gsap.from(sum.scale, { x: 0, y: 0, duration: 0.4, delay: 0.3, ease: 'back.out(2)' }); }
    return {
      set: a => { sum.set(a); },
      title: (t, l) => { if (l <= lv) return; lv = l; const i = mid.getChildIndex(word); word.free(); word = new WordArt(t, 118, 16); word.y = 88; mid.addChildAt(word, i); fit(); sfx.tier(); if (!this.calm) { word.pop(); gsap.fromTo(mid, { rotation: 0.05 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1.4,0.3)' }); const { width: W, height: H } = this.app.screen; this.fx.burst(W / 2, H * 0.45, 46, 0xffe08a, 900, 44); } },
      close: () => { clearInterval(clock); this.app.ticker.remove(tick); this.shows = this.shows.filter(x => x !== fit); const end = () => { for (const a of acts) a.dispose(); still([dim, sum.scale, mid, box]); word.free(); box.destroy({ children: true }); }; if (this.calm) end(); else gsap.to(box, { alpha: 0, duration: 0.22, onComplete: end }); },
    };
  }
  /** The mixtape goes into the deck and night falls. */
  tape(title: string, sub: string, who: string, wait: (ms: number) => Promise<void>, flip: () => void) {
    const box = new Container(), dim = new Graphics(), t = new Container(), tape = new Sprite(tex.cassette), glow = new Sprite(tex.glow), word = new WordArt(title, 74), plate = new NineSliceSprite({ texture: tex.capsule, leftWidth: 84, rightWidth: 84, topHeight: 80, bottomHeight: 84 }), b = label(sub, 32, C.cream, 0x4a0127, 6);
    glow.anchor.set(0.5); glow.scale.set(8); glow.tint = 0xff3fa8; glow.blendMode = 'add'; glow.alpha = 0.7; tape.anchor.set(0.5); tape.scale.set(0.74); tape.y = -10; word.y = 120; word.scale.set(Math.min(1, 560 / word.span));
    plate.width = (b.width + 110) * 2; plate.height = 156; plate.scale.set(0.5); plate.position.set(-plate.width / 4, 168); b.anchor.set(0.5); b.y = 205; t.addChild(glow, tape, word, plate, b);
    const face = new Actor(who); face.calm = this.calm; face.dance = 2; face.play('yes', 9); face.view.position.set(0, -112); face.view.scale.set(0.85); t.addChildAt(face.view, 1);
    box.addChild(dim, t); this.app.stage.addChildAt(box, this.app.stage.getChildIndex(this.fx.view));
    const fit = () => { const { width: W, height: H } = this.app.screen; dim.clear().rect(0, 0, W, H).fill({ color: 0x12062f, alpha: 0.7 }); const room = this.tall ? H - this.hud.offsetHeight : this.at(0, ROWS - 1, 0, CH / 2).y - 6, k = Math.min(1.1, W / 620, room / 655); t.position.set(W / 2, (this.tall ? (room - 655 * k) / 2 : 0) + 405 * k); t.scale.set(k); }; fit(); this.shows.push(fit);
    const tick = () => { const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000); face.tick(dt); if (!this.calm) { tape.rotation = Math.sin(this.t * 2.6) * 0.05; word.wave(sound.beat(), 6); } }; this.app.ticker.add(tick);
    return (async () => {
      const k = t.scale.x; if (!this.calm) { gsap.from(t, { y: -500, rotation: -0.6, duration: 0.7, ease: 'back.out(1.2)' }); gsap.from(dim, { alpha: 0, duration: 0.3 }); }
      await wait(700); sfx.tape(); this.shake(8); await wait(1500);
      if (!this.calm) { gsap.to(t.scale, { x: k * 0.25, y: k * 0.25, duration: 0.35, ease: 'power2.in' }); gsap.to(t, { y: this.app.screen.height + 120, duration: 0.35, ease: 'power2.in' }); await wait(340); }
      sfx.tape(); flip(); this.shake(14); this.app.ticker.remove(tick); this.shows = this.shows.filter(x => x !== fit); still([t, t.scale, dim]); face.dispose(); word.free(); box.destroy({ children: true });
    })();
  }
}
