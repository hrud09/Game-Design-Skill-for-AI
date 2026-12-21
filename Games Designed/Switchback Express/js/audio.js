window.SE = window.SE || {};

SE.Audio = (() => {
  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.12, slideTo = null) {
    if (muted) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    playClack() {
      tone(220, 0.06, 'triangle', 0.14, 140);
    },
    playClank(chainLen = 1) {
      const base = 320 + Math.min(chainLen, 6) * 55;
      tone(base, 0.11, 'square', 0.08, base * 1.12);
    },
    playPop() {
      tone(523.25, 0.12, 'triangle', 0.14, 659.25);
      setTimeout(() => tone(783.99, 0.18, 'triangle', 0.14, 1046.5), 60);
    },
    playCardTrigger() {
      tone(660, 0.09, 'sine', 0.11, 880);
    },
    playRebound() {
      tone(240, 0.16, 'sawtooth', 0.09, 480);
    },
    playCrash() {
      tone(130, 0.25, 'sawtooth', 0.16, 45);
    },
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 85);
      });
    },
    playClick() {
      tone(440, 0.04, 'sine', 0.07);
    }
  };
})();
