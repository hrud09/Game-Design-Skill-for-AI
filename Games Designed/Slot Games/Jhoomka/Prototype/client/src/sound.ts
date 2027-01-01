// All placeholder audio is made in code: an original two-part tune (day and mixtape) and the effects.
let ctx: AudioContext | null = null, fxOut: GainNode, musicOut: GainNode, duckNode: GainNode, hiss: AudioBuffer;
const BPM = 104, STEP = 60 / BPM / 4;
let t0 = 0, step = 0, timer = 0, free = false;
const hz = (n: number) => 220 * 2 ** (n / 12);
// Steps of a bright pentatonic scale on A. -1 is a rest.
const TUNE = { day: [12, -1, 14, 16, -1, 14, 12, -1, 9, -1, 12, -1, 7, -1, -1, -1, 9, -1, 12, 14, -1, 16, 19, -1, 16, 14, 12, -1, 14, -1, -1, -1], free: [19, -1, 16, 19, 21, -1, 19, 16, 14, 16, -1, 14, 12, -1, 14, -1, 16, -1, 14, 16, 19, -1, 24, -1, 21, 19, 16, 14, 16, -1, 19, -1] };
const BASS = { day: [-12, -12, -15, -17], free: [-12, -8, -15, -17] };
export const sound = {
  on: true, music: true,
  unlock() {
    if (!ctx) {
      ctx = new AudioContext(); const press = ctx.createDynamicsCompressor(); press.connect(ctx.destination);
      fxOut = ctx.createGain(); fxOut.connect(press); duckNode = ctx.createGain(); duckNode.connect(press); musicOut = ctx.createGain(); musicOut.connect(duckNode);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      t0 = ctx.currentTime + 0.05; timer = window.setInterval(schedule, 60);
      document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else void ctx?.resume(); });
    }
    void ctx.resume(); this.apply();
  },
  apply() { if (!ctx) return; fxOut.gain.setTargetAtTime(this.on ? 0.34 : 0, ctx.currentTime, 0.02); musicOut.gain.setTargetAtTime(this.music ? 0.16 : 0, ctx.currentTime, 0.1); },
  mixtape(on: boolean) { free = on; },
  duck(seconds: number) { if (!ctx) return; const g = duckNode.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.25, t, 0.08); g.setTargetAtTime(1, t + seconds, 0.4); },
  /** Beats since the music began. Everything that dances follows this. */
  beat() { return ctx && ctx.state === 'running' ? Math.max(0, ctx.currentTime - t0) / (STEP * 4) : performance.now() / 1000 / (STEP * 4); },
};
function note(out: GainNode, f: number, t: number, len: number, type: OscillatorType, vol: number, to = f, attack = 0.006) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function noise(out: GainNode, t: number, len: number, vol: number, freq: number, type: BiquadFilterType = 'highpass', to = freq) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = hiss; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len);
}
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  while (t0 + step * STEP < ctx.currentTime - 0.05) step++; // after a pause, rejoin on the beat
  while (t0 + step * STEP < ctx.currentTime + 0.16) {
    const t = t0 + step * STEP, i = step % 32, s = i % 16; step++; if (!sound.music) continue;
    // hand-drum pattern: low slide on 1, taps between
    if (s === 0 || s === 6 || s === 10) note(musicOut, 150, t, 0.24, 'sine', 1, 62);
    if (s === 4 || s === 12 || (free && s === 14)) { note(musicOut, 420, t, 0.09, 'triangle', 0.55, 300); noise(musicOut, t, 0.05, 0.3, 2500); }
    if (s % 2 === 0 || free) noise(musicOut, t, 0.035, s % 4 === 2 ? 0.28 : 0.12, 7000);
    const bar = (Math.floor(step / 16) + 0) % 4, b = BASS[free ? 'free' : 'day'][bar]; if ([0, 3, 6, 8, 11, 14].includes(s)) note(musicOut, hz(b + (s === 11 ? 7 : 0)), t, 0.2, 'triangle', 0.9);
    const m = TUNE[free ? 'free' : 'day'][i]; if (m >= 0) { note(musicOut, hz(m), t, 0.34, 'sawtooth', 0.16, hz(m), 0.02); note(musicOut, hz(m + 12), t, 0.25, 'square', 0.06); }
    if (s === 8) for (const c of [0, 4, 7]) note(musicOut, hz(b + 12 + c), t, 0.4, 'triangle', 0.16, hz(b + 12 + c), 0.03);
  }
}
const fx = (f: (t: number) => void) => () => { if (ctx && ctx.state === 'running' && sound.on) f(ctx.currentTime); };
const bells = (t: number, f: number, v = 0.35) => [1, 2.76, 5.4].forEach((h, i) => note(fxOut, f * h, t + i * 0.008, 0.95 - i * 0.22, 'sine', v / (i + 1)));
const run = (t: number, notes: number[], gap: number, len = 0.3) => notes.forEach((n, i) => { note(fxOut, hz(n), t + i * gap, len, 'triangle', 0.5); note(fxOut, hz(n + 12), t + i * gap, len * 0.7, 'sine', 0.2); });
export const sfx = {
  click: fx(t => { note(fxOut, 700, t, 0.05, 'square', 0.12, 980); }),
  whoosh: fx(t => noise(fxOut, t, 0.35, 0.4, 400, 'bandpass', 3200)),
  spin: fx(t => { note(fxOut, 120, t, 0.16, 'square', 0.16, 240); noise(fxOut, t, 0.5, 0.3, 300, 'bandpass', 2600); }),
  tape: fx(t => { noise(fxOut, t, 0.06, 0.9, 1400, 'bandpass'); note(fxOut, 90, t, 0.12, 'square', 0.5, 50); noise(fxOut, t + 0.16, 0.08, 0.9, 900, 'bandpass'); note(fxOut, 150, t + 0.16, 0.1, 'square', 0.4, 60); }),
  stop: (r: number) => fx(t => { note(fxOut, 170 + r * 14, t, 0.13, 'sine', 1, 55); noise(fxOut, t, 0.04, 0.35, 1800, 'bandpass'); })(),
  scatter: (n: number) => fx(t => bells(t, 620 + n * 140))(),
  wild: fx(t => run(t, [12, 19, 24], 0.05, 0.25)),
  heart: fx(t => { note(fxOut, 75, t, 0.16, 'sine', 1, 45); note(fxOut, 70, t + 0.17, 0.2, 'sine', 0.8, 40); }),
  coin: fx(t => note(fxOut, 1320, t, 0.09, 'sine', 0.16, 1760)),
  small: fx(t => run(t, [12, 16, 19], 0.07, 0.22)),
  medium: fx(t => run(t, [7, 12, 16, 19, 24], 0.075, 0.3)),
  big: fx(t => { run(t, [0, 7, 12, 7, 12, 16, 19, 24, 19, 24, 28, 24], 0.1, 0.4); [0, 4, 8].forEach(k => note(fxOut, 130, t + k * 0.1, 0.3, 'sine', 1, 48)); }),
  tier: fx(t => { noise(fxOut, t, 0.5, 0.4, 500, 'bandpass', 6000); bells(t + 0.1, 880); note(fxOut, 110, t + 0.1, 0.4, 'sine', 1, 40); }),
  bonus: fx(t => { run(t, [0, 4, 7, 12, 16, 19, 24, 28], 0.08, 0.5); bells(t + 0.65, 1046); }),
  stamp: fx(t => { note(fxOut, 190, t, 0.18, 'square', 0.35, 60); bells(t, 1250, 0.2); }),
  pop: fx(t => note(fxOut, 300, t, 0.09, 'sine', 0.5, 720)),
};
addEventListener('pagehide', () => clearInterval(timer));
