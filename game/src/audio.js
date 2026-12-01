// Synthesised sound: no audio files, no network. Everything is a short
// oscillator sweep through one shared AudioContext, created only after the
// first gesture so a headless screenshot run stays silent and error-free.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(startFreq, endFreq, seconds, type, peak) {
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + seconds);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.05);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    ping(depth) {
      tone(920 - depth * 320, 170, 0.55 + depth * 0.35, 'sine', 0.16);
    },
    reveal() {
      tone(1320, 1760, 0.09, 'sine', 0.05);
    },
    hit() {
      tone(150, 38, 0.4, 'triangle', 0.28);
    },
    wave() {
      tone(520, 780, 0.22, 'sine', 0.09);
    },
    over() {
      tone(320, 60, 0.9, 'sawtooth', 0.12);
    },
  };
}
