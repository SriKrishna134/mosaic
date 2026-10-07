/**
 * Small, dependency-free Web Audio synthesis for the auscultation
 * hotspots in the systemic exam. Not recorded stethoscope audio — a
 * clean approximation so the interaction has sound without shipping
 * media files. Swap for real recordings later by replacing the body
 * of `playAuscultation` with an <audio> src lookup per `sound` key.
 */
export function playAuscultation(sound) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();

  const heartBeat = (loud = false) => {
    const beat = (t, gainMul = 1) => {
      const o1 = ctx.createOscillator(), g1 = ctx.createGain();
      o1.frequency.setValueAtTime(75, ctx.currentTime + t);
      o1.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + t + 0.12);
      g1.gain.setValueAtTime(0, ctx.currentTime + t);
      g1.gain.linearRampToValueAtTime(0.45 * gainMul, ctx.currentTime + t + 0.02);
      g1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.14);
      o1.connect(g1); g1.connect(ctx.destination);
      o1.start(ctx.currentTime + t); o1.stop(ctx.currentTime + t + 0.15);

      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.frequency.setValueAtTime(95, ctx.currentTime + t + 0.3);
      o2.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + t + 0.38);
      g2.gain.setValueAtTime(0, ctx.currentTime + t + 0.3);
      g2.gain.linearRampToValueAtTime((loud ? 0.5 : 0.3) * gainMul, ctx.currentTime + t + 0.32);
      g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.42);
      o2.connect(g2); g2.connect(ctx.destination);
      o2.start(ctx.currentTime + t + 0.3); o2.stop(ctx.currentTime + t + 0.45);
    };
    for (let i = 0; i < 3; i++) beat(i * 0.62, i === 0 ? 1 : 0.9);
  };

  const wheeze = () => {
    for (let i = 0; i < 2; i++) {
      const t = i * 1.6;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(320, ctx.currentTime + t);
      o.frequency.linearRampToValueAtTime(260, ctx.currentTime + t + 0.9);
      g.gain.setValueAtTime(0, ctx.currentTime + t);
      g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + t + 0.15);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + t + 0.9);
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass"; filt.frequency.value = 300; filt.Q.value = 4;
      o.connect(filt); filt.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.9);
    }
  };

  const crackle = () => {
    for (let i = 0; i < 26; i++) {
      const t = 0.2 + (i / 26) * 1.4 + Math.random() * 0.04;
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.01, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.exp(-j / 70);
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = 0.22;
      src.buffer = buf; src.connect(g); g.connect(ctx.destination);
      src.start(ctx.currentTime + t);
    }
  };

  const distant = () => heartBeat(false);
  const loudP2  = () => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(110, ctx.currentTime);
    g.gain.setValueAtTime(0.4, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.3);
    heartBeat(true);
  };
  const murmur = () => {
    heartBeat(false);
    setTimeout(() => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = 140;
      g.gain.setValueAtTime(0.1, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass"; filt.frequency.value = 160; filt.Q.value = 2;
      o.connect(filt); filt.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.4);
    }, 150);
  };

  const map = { wheeze, crackle, distant, loud_p2: loudP2, murmur };
  (map[sound] || distant)();
}
