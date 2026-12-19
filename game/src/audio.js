// Tiny WebAudio engine hum and chimes; starts only after a user gesture.
export function makeAudio() {
  let ctx = null, osc = null, gain = null, muted = false;
  function ensure() {
    if (ctx || muted) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 72;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
      gain = ctx.createGain(); gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
    } catch { ctx = null; }
  }
  function tone(freq, dur = 0.16, vol = 0.08) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    ensure,
    engine(throttle, speed) { if (osc) osc.frequency.value = 58 + throttle * 64 + speed * 0.08; },
    gate(combo) { tone(660 + combo * 60); setTimeout(() => tone(990 + combo * 60), 80); },
    drop() { tone(440, 0.2); },
    splash() { tone(220, 0.3, 0.06); },
    hit() { tone(120, 0.35, 0.12); },
    win() { [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => tone(n, 0.3), i * 130)); },
    toggleMute() { muted = !muted; if (gain) gain.gain.value = muted ? 0 : 0.035; return muted; },
  };
}
