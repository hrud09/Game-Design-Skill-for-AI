/* Tiny synthesised sounds, so the prototype needs no audio files. */
(function () {
  let ctx;
  function tone(freq, end, length, volume, type, delay = 0) {
    try {
      ctx = ctx || new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + length);
      g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length);
    } catch (e) { /* sound is optional */ }
  }
  window.PM_AUDIO = {
    paper() { tone(900, 300, 0.05, 0.05, 'triangle'); },
    stamp() { tone(130, 38, 0.3, 0.7, 'sine'); tone(320, 60, 0.08, 0.25, 'square'); },
    fail() { tone(220, 110, 0.9, 0.18, 'triangle'); tone(208, 104, 0.9, 0.12, 'triangle', 0.12); },
    bell() { tone(660, 640, 0.6, 0.15, 'sine'); }
  };
})();
