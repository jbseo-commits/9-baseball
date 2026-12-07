// Synthesized battle sounds (WebAudio, no files). Each hit type has its own body so a guard, a parry and a
// hit are told apart by ear: guard = dull clank, parry = bright bell with a tail, hit = low thud.
// The rain stays under the arena. The action score uses pitched strings, plucks and drums on the stage clock.

const BED_LEVEL = 0.055;
const MASTER_LEVEL = 0.55;
const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createSound() {
  let ctx = null, master = null, verb = null, muted = false, bed = null;
  let scoreActive = false, scoreBus = null;
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER_LEVEL;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
      verb = ctx.createConvolver();
      verb.buffer = impulse(ctx, 1.6, 2.6);
      const vg = ctx.createGain();
      vg.gain.value = 0.32;
      verb.connect(vg).connect(master);
    }
    if (ctx.state === 'suspended' && !hidden()) ctx.resume().catch(() => {});
    return ctx;
  }

  const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

  /** The rain bed: 4 s of soft pink noise with droplet ticks, looped, band-limited, faded in. */
  function startBed() {
    if (bed || !ctx) return;
    const sr = ctx.sampleRate, n = Math.floor(sr * 4);
    const buf = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1; // pink noise (Paul Kellet's economy filter)
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
      }
      for (let k = 0; k < 90; k++) { // droplets: short bright ticks scattered over the loop
        const at = Math.floor(Math.random() * (n - sr * 0.01)), amp = 0.12 + Math.random() * 0.3, len = Math.floor(sr * (0.002 + Math.random() * 0.006));
        for (let i = 0; i < len; i++) d[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-5 * i / len);
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    src.connect(hp).connect(lp).connect(g).connect(master);
    src.start();
    g.gain.setTargetAtTime(BED_LEVEL, ctx.currentTime, 0.9);
    bed = src;
  }

  function releaseScore() {
    if (!scoreBus) return;
    const tail = scoreBus;
    scoreBus = null;
    tail.gain.setTargetAtTime(0, ctx.currentTime, 0.013);
    setTimeout(() => tail.disconnect(), 75);
  }

  const onVisibility = () => {
    if (!ctx) return;
    if (hidden()) {
      releaseScore();
      ctx.suspend().catch(() => {});
    } else ctx.resume().catch(() => {});
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

  const noiseBuf = new Map();
  function noise(dur) {
    const key = Math.ceil(dur * 10);
    if (!noiseBuf.has(key)) {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * key / 10), ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf.set(key, b);
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf.get(key);
    return s;
  }

  function env(t, a, peak, d, node = ctx.createGain()) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return node;
  }

  function tone(t, { type = 'sine', f0, f1 = f0, a = 0.003, peak = 0.3, d = 0.2, send = 0, out = master }) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
    const g = env(t, a, peak, d);
    o.connect(g).connect(out);
    if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s).connect(verb); }
    o.start(t); o.stop(t + a + d + 0.05);
  }

  function hiss(t, { type = 'bandpass', f0 = 1200, f1 = f0, q = 1, a = 0.002, peak = 0.3, d = 0.15, send = 0, out = master }) {
    const s = noise(a + d + 0.1);
    const f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    const g = env(t, a, peak, d);
    s.connect(f).connect(g).connect(out);
    if (send) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg).connect(verb); }
    s.start(t); s.stop(t + a + d + 0.05);
  }

  function bell(t, base, { peak = 0.16, d = 0.6, send = 0.5 } = {}) {
    [[1, 1], [1.505, 0.6], [2.25, 0.4], [3.01, 0.25], [4.2, 0.15]].forEach(([r, k]) =>
      tone(t, { f0: base * r, peak: peak * k, d: d * (1.2 - r * 0.15), send }));
  }

  const SOUNDS = {
    nock: (t) => hiss(t, { type: 'highpass', f0: 2600, peak: 0.08, d: 0.03 }),
    draw: (t) => hiss(t, { f0: 380, f1: 900, q: 6, a: 0.05, peak: 0.07, d: 0.2 }),
    loose: (t) => { tone(t, { type: 'triangle', f0: 190, f1: 120, peak: 0.22, d: 0.12 }); hiss(t, { type: 'highpass', f0: 3000, peak: 0.12, d: 0.02 }); hiss(t + 0.02, { f0: 900, f1: 2400, q: 1.5, peak: 0.1, d: 0.16 }); },
    looseHeavy: (t) => { tone(t, { type: 'triangle', f0: 130, f1: 70, peak: 0.32, d: 0.2 }); hiss(t, { f0: 600, f1: 2600, q: 1.2, peak: 0.2, d: 0.22, send: 0.2 }); },
    charge: (t) => { tone(t, { type: 'sawtooth', f0: 90, f1: 420, a: 0.5, peak: 0.07, d: 0.15 }); hiss(t, { f0: 400, f1: 3000, q: 4, a: 0.55, peak: 0.08, d: 0.08 }); },
    whoosh: (t) => hiss(t, { f0: 700, f1: 2600, q: 1.4, a: 0.02, peak: 0.16, d: 0.16 }),
    slash: (t) => { hiss(t, { f0: 1800, f1: 5200, q: 2, a: 0.01, peak: 0.22, d: 0.1 }); tone(t + 0.03, { type: 'sine', f0: 2600, f1: 1900, peak: 0.05, d: 0.18, send: 0.3 }); },
    hit: (t) => { tone(t, { f0: 130, f1: 48, peak: 0.5, d: 0.16 }); hiss(t, { type: 'lowpass', f0: 900, peak: 0.28, d: 0.07 }); },
    hitBig: (t) => { tone(t, { f0: 110, f1: 36, peak: 0.6, d: 0.32 }); tone(t, { type: 'square', f0: 70, f1: 40, peak: 0.12, d: 0.2 }); hiss(t, { type: 'lowpass', f0: 1400, f1: 300, peak: 0.36, d: 0.2, send: 0.2 }); },
    guard: (t) => { [820, 1243, 1975].forEach((f, i) => tone(t, { type: 'square', f0: f, f1: f * 0.97, peak: 0.05 / (i + 1), d: 0.12 })); hiss(t, { f0: 2200, q: 2, peak: 0.2, d: 0.05 }); tone(t, { f0: 160, f1: 90, peak: 0.25, d: 0.08 }); },
    guardHeavy: (t) => { [620, 930, 1480].forEach((f, i) => tone(t, { type: 'square', f0: f, f1: f * 0.95, peak: 0.07 / (i + 1), d: 0.2, send: 0.2 })); hiss(t, { f0: 1800, q: 1.4, peak: 0.28, d: 0.09 }); tone(t, { f0: 120, f1: 55, peak: 0.4, d: 0.16 }); },
    parry: (t) => { hiss(t, { type: 'highpass', f0: 4000, peak: 0.3, d: 0.03 }); bell(t, 1680, { peak: 0.2, d: 0.55, send: 0.6 }); tone(t, { f0: 220, f1: 110, peak: 0.2, d: 0.08 }); },
    parryPrecise: (t) => { hiss(t, { type: 'highpass', f0: 4200, peak: 0.34, d: 0.04 }); bell(t, 1760, { peak: 0.22, d: 0.8, send: 0.7 }); bell(t + 0.05, 2640, { peak: 0.1, d: 0.9, send: 0.8 }); tone(t, { f0: 200, f1: 90, peak: 0.25, d: 0.1 }); },
    counter: (t) => { hiss(t, { f0: 1500, q: 1.5, peak: 0.25, d: 0.08 }); tone(t, { f0: 150, f1: 60, peak: 0.35, d: 0.12 }); },
    counterCrit: (t) => { hiss(t, { f0: 1800, q: 1.2, peak: 0.32, d: 0.12, send: 0.2 }); tone(t, { f0: 140, f1: 45, peak: 0.45, d: 0.2 }); bell(t, 1320, { peak: 0.08, d: 0.5 }); },
    heavyCounter: (t) => { hiss(t, { f0: 2600, f1: 700, q: 1.1, a: 0.005, peak: 0.34, d: 0.16, send: 0.3 }); tone(t, { f0: 95, f1: 34, peak: 0.6, d: 0.3 }); tone(t, { type: 'square', f0: 62, f1: 40, peak: 0.1, d: 0.16 }); bell(t + 0.01, 1180, { peak: 0.1, d: 0.6, send: 0.5 }); },
    finisherCharge: (t) => { hiss(t, { f0: 200, f1: 4000, q: 3, a: 0.4, peak: 0.16, d: 0.05, send: 0.3 }); tone(t, { type: 'sawtooth', f0: 55, f1: 110, a: 0.4, peak: 0.1, d: 0.1 }); },
    finisher: (t) => { hiss(t, { f0: 3200, f1: 900, q: 1, a: 0.005, peak: 0.45, d: 0.25, send: 0.5 }); tone(t, { f0: 70, f1: 28, peak: 0.7, d: 0.6 }); bell(t + 0.02, 980, { peak: 0.14, d: 1.4, send: 0.9 }); },
    dash: (t) => { hiss(t, { f0: 500, f1: 1800, q: 1.2, a: 0.03, peak: 0.2, d: 0.22 }); tone(t + 0.36, { f0: 120, f1: 60, peak: 0.25, d: 0.1 }); },
    backstep: (t) => { hiss(t, { f0: 900, f1: 600, q: 1.5, peak: 0.1, d: 0.16 }); tone(t + 0.38, { f0: 110, f1: 60, peak: 0.18, d: 0.08 }); },
    thunder: (t) => hiss(t, { type: 'lowpass', f0: 220, f1: 60, q: 0.7, a: 0.25, peak: 0.22, d: 2.2, send: 0.4 }),
    victory: (t) => [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.12, { type: 'triangle', f0: f, peak: 0.14, d: 0.6, send: 0.5 })),
    defeat: (t) => [330, 262, 196].forEach((f, i) => tone(t + i * 0.22, { type: 'triangle', f0: f, f1: f * 0.98, peak: 0.12, d: 0.7, send: 0.5 })),
    ui: (t) => tone(t, { type: 'square', f0: 880, f1: 660, peak: 0.04, d: 0.05 }),
    place: (t) => { tone(t, { type: 'triangle', f0: 520, f1: 780, peak: 0.08, d: 0.07 }); hiss(t, { type: 'highpass', f0: 3000, peak: 0.05, d: 0.02 }); },
    confirm: (t) => { tone(t, { type: 'triangle', f0: 330, f1: 660, peak: 0.12, d: 0.12 }); hiss(t, { f0: 800, f1: 2400, q: 1, peak: 0.08, d: 0.15 }); },
  };

  function playScore({ kind, notes, hold, drum, bass }, speed) {
    if (!scoreActive || muted || hidden() || ctx?.state !== 'running') return;
    if (kind === 'rest') { releaseScore(); return; }
    if (!scoreBus) {
      scoreBus = ctx.createGain();
      scoreBus.gain.value = 0.62;
      scoreBus.connect(master);
    }
    const out = scoreBus;
    const t = ctx.currentTime + 0.005;
    const sustain = hold / speed;
    const pluck = kind === 'pickup' || kind === 'precise' || kind === 'evade';
    for (const note of notes) {
      const f0 = frequency(note);
      if (pluck) {
        tone(t, { f0, type: 'triangle', peak: 0.16, d: sustain, out });
        tone(t, { f0: f0 * 2.006, peak: 0.025, d: sustain * 0.33, out });
      } else {
        tone(t, { f0, type: 'triangle', a: 0.026, peak: 0.17 / Math.sqrt(notes.length), d: sustain, out });
        tone(t + 0.016, { f0: f0 * 1.004, a: 0.06, peak: 0.065 / Math.sqrt(notes.length), d: sustain * 0.84, out });
      }
    }
    if (bass != null) {
      const f0 = frequency(bass);
      tone(t, { f0, a: 0.01, peak: 0.24, d: sustain * 1.07, out });
      tone(t, { f0: f0 * 2, type: 'triangle', peak: 0.09, d: sustain * 0.64, out });
    }
    if (drum === 'rim') {
      hiss(t, { f0: 2900, q: 3.5, peak: kind === 'pickup' ? 0.09 : 0.18, d: 0.04, out });
    } else if (drum) {
      const crash = drum === 'crash';
      tone(t, { f0: crash ? 120 : 96, f1: 40, peak: crash ? 0.42 : 0.28, d: crash ? 0.29 : 0.14, out });
      hiss(t, { f0: crash ? 4400 : 310, q: 0.9, peak: 0.17, d: crash ? 0.32 : 0.05, out });
    }
  }

  return {
    unlock() { if (ensure()) startBed(); },
    play(id, { delay = 0 } = {}) {
      if (muted || hidden() || !SOUNDS[id]) return;
      const c = ensure();
      if (!c) return;
      try { SOUNDS[id](c.currentTime + 0.005 + delay); } catch { /* a dropped sound never breaks the show */ }
    },
    setMuted(v) {
      muted = v;
      if (ctx) master.gain.setTargetAtTime(v ? 0 : MASTER_LEVEL, ctx.currentTime, 0.025);
      if (v) releaseScore();
    },
    beginScore() { scoreActive = true; },
    playScore,
    endScore() { scoreActive = false; releaseScore(); },
    get muted() { return muted; },
    close() {
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      scoreActive = false;
      releaseScore();
      try { bed?.stop(); } catch { /* already stopped */ }
      bed = null;
      ctx?.close?.(); ctx = null;
    },
  };
}

function impulse(ctx, seconds, decay) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decay;
  }
  return b;
}
