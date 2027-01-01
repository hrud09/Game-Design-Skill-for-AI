import { gsap } from 'gsap';
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { C, FONT, still, tex, type Pose } from './art.ts';
import { EMPTY, info, ready, show } from './sheets.ts';
import { sound } from './sound.ts';
/** Which drawn animation plays for each expression, when it exists. */
const DRAWN: Partial<Record<Pose, string>> = { calm: 'A01', rest: 'A02', glance: 'A03', happy: 'A04', yes: 'A05', wow: 'A07', laugh: 'A08', grump: 'A09', cool: 'A16', smug: 'A11', think: 'A10' };
/** A drawn animation already has its own hops and sways. */
const DRAWN_READY = (who: string, p: Pose) => !!DRAWN[p] && ready(`${who}-${DRAWN[p]}`);

/** A character puppet: swaps expressions with squash and stretch, blinks, glances around and moves to the beat. */
export class Actor {
  readonly view = new Container();
  calm = false; dance = 0; flip = 1;
  private rig = new Container(); private body = new Container(); private face = new Sprite(); private drawn = new Sprite(); private reel: string | null = null; private clock = 0; private bubble = new Container(); private back = new Graphics(); private words = new Text({ text: '', style: { fontFamily: FONT, fontWeight: '700', fontSize: 24, fill: 0x3b1027, align: 'center', wordWrap: true, wordWrapWidth: 230 } });
  private pose: Pose = 'calm'; private next = 2; private hold = 0; private hush: gsap.core.Tween | null = null; private act: gsap.core.Timeline | null = null;
  constructor(public who: string, private bubbleAt = { x: 0, y: -318, tail: 20 }, private phase = 0) {
    this.face.anchor.set(0.5, 1); this.body.addChild(this.face, this.drawn); this.rig.addChild(this.body); this.words.anchor.set(0.5); this.bubble.addChild(this.back, this.words); this.bubble.visible = false; this.view.addChild(this.rig, this.bubble); this.wear('calm');
  }
  private wear(p: Pose) {
    this.pose = p; this.face.texture = tex[`${this.who}-${p}`]; const id = `${this.who}-${DRAWN[p]}`;
    this.clock = 0; this.reel = DRAWN[p] && ready(id) ? id : null; this.face.visible = !this.reel; this.drawn.visible = !!this.reel;
    if (this.reel) show(this.drawn, this.reel, 0, 300, true); else this.drawn.texture = EMPTY;
  }
  private roll(dt: number) { if (!this.reel) return; const i = info(this.reel), t = ((this.clock += dt) * 1000) / i.ms; show(this.drawn, this.reel, (i.loop ? t % 1 : Math.min(0.999, t)) * 16, 300, true); }
  /** Strong acting for game events. */
  play(pose: Pose, seconds = 2.5, who = this.who) {
    const swap = who !== this.who; this.who = who; this.hold = seconds; this.next = seconds + 0.5;
    if (this.calm) { this.wear(pose); return; }
    this.act?.kill(); this.body.scale.set(1); this.body.rotation = 0; this.body.y = 0;
    const big = pose === 'laugh' || pose === 'yes' || pose === 'wow', t = (this.act = gsap.timeline());
    if (swap) t.to(this.body, { y: 330, duration: 0.14, ease: 'power2.in' }).add(() => this.wear(pose)).to(this.body, { y: 0, duration: 0.5, ease: 'back.out(1.9)' });
    else t.to(this.body.scale, { x: 1.1, y: 0.86, duration: 0.07 }).add(() => this.wear(pose)).to(this.body.scale, { x: 0.94, y: 1.1, duration: 0.1 }).to(this.body.scale, { x: 1, y: 1, duration: 0.55, ease: 'elastic.out(1.1,0.4)' });
    if (big && !DRAWN_READY(this.who, pose)) t.to(this.body, { y: -34, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: pose === 'laugh' ? 5 : 1 }, swap ? 0.5 : 0.12);
    if (pose === 'laugh' && !DRAWN_READY(this.who, pose)) t.to(this.body, { rotation: 0.07, duration: 0.14, yoyo: true, repeat: 5, ease: 'sine.inOut' }, '<');
    if (pose === 'sad') t.to(this.body, { rotation: -0.05, duration: 0.5, yoyo: true, repeat: 1 }, 0.1);
  }
  /** Stops every running animation. Call before destroying the view. */
  dispose() { this.act?.kill(); this.hush?.kill(); still([this.view, this.view.scale, this.bubble.scale]); }
  rest() { this.hold = 0; if (this.pose !== 'calm') this.play('calm', 0); }
  say(text: string, seconds = 2.2) {
    this.hush?.kill(); this.words.text = text; const w = this.words.width + 40, h = this.words.height + 20, { x, y, tail } = this.bubbleAt;
    this.back.clear().roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 24).fill(C.night).poly([tail - 16, h / 2 - 2, tail + 16, h / 2 - 2, tail + 4, h / 2 + 26]).fill(C.night).roundRect(-w / 2, -h / 2, w, h, 20).fill(C.cream).poly([tail - 10, h / 2 - 3, tail + 10, h / 2 - 3, tail + 3, h / 2 + 17]).fill(C.cream);
    this.bubble.position.set(x, y); this.bubble.visible = true; gsap.killTweensOf(this.bubble.scale);
    if (!this.calm) gsap.fromTo(this.bubble.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(2.4)' }); else this.bubble.scale.set(1);
    this.hush = gsap.delayedCall(seconds, () => this.quiet());
  }
  quiet() { if (!this.bubble.visible) return; if (this.calm) { this.bubble.visible = false; return; } gsap.to(this.bubble.scale, { x: 0, y: 0, duration: 0.15, onComplete: () => { this.bubble.visible = false; } }); }
  tick(dt: number) {
    if (this.calm) return;
    this.roll(dt);
    const b = sound.beat() + this.phase, hop = Math.abs(Math.sin(b * Math.PI)), d = 0.35 + this.dance;
    this.rig.y = -hop * 9 * d; this.rig.rotation = Math.sin(b * Math.PI) * 0.028 * d; this.rig.scale.set(this.flip * (1 + (1 - hop) * 0.014 * d), 1 - (1 - hop) * 0.02 * d);
    if (this.hold > 0 && (this.hold -= dt) <= 0) this.play('calm', 0);
    if (this.hold <= 0 && (this.next -= dt) < 0) { // small idle life
      if (this.pose !== 'calm') { this.wear('calm'); this.next = 1.2 + Math.random() * 2.6; }
      else { const k = Math.random(); this.wear(k < 0.6 ? 'rest' : k < 0.8 ? 'glance' : k < 0.9 ? 'cool' : 'wink'); this.next = this.reel ? info(this.reel).ms / 1000 : k < 0.6 ? 0.13 : 0.9; }
    }
  }
}
