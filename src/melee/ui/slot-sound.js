// Synth cues for the 단련 slot roll: a rising charge, one tick per tile the cursor visits (pitch climbs as the reel
// slows), and the landing hit (a low thump under a bright three-note chime). WebAudio only, no files, so the cues
// cost nothing in dist. Muted callers get a no-op object.

export function createSlotSound(muted = false) {
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
  if (muted || !AC) return { charge() {}, tick() {}, land() {}, close() {} };
  let ctx = null, out = null;
  const ensure = () => {
    if (!ctx) {
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.5;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 5;
      out.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const tone = (type, freq, at, dur, gain, glideTo) => {
    const c = ensure();
    const osc = c.createOscillator(), env = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env).connect(out);
    osc.start(at); osc.stop(at + dur + 0.02);
  };
  const noise = (at, dur, gain, from, to) => {
    const c = ensure();
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), filter = c.createBiquadFilter(), env = c.createGain();
    src.buffer = buf;
    filter.type = 'bandpass'; filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + dur);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter).connect(env).connect(out);
    src.start(at);
  };
  return {
    /** 0..1 rising whoosh while the card charges. */
    charge(seconds = 0.45) {
      const t = ensure().currentTime;
      noise(t, seconds, 0.35, 300, 2600);
      tone('sawtooth', 110, t, seconds, 0.05, 330);
    },
    /** One reel step; `progress` 0..1 raises the pitch so the slowdown reads as tension. */
    tick(progress = 0) {
      const t = ensure().currentTime;
      tone('square', 520 + progress * 640, t, 0.045, 0.12);
      tone('triangle', 1040 + progress * 1280, t, 0.03, 0.05);
    },
    /** 땅! — thump, crack and a rising major chime. */
    land() {
      const t = ensure().currentTime;
      tone('sine', 150, t, 0.32, 0.9, 45);
      noise(t, 0.12, 0.6, 4000, 900);
      [784, 988, 1319].forEach((f, i) => tone('triangle', f, t + 0.06 + i * 0.07, 0.42, 0.22));
      tone('square', 1568, t + 0.27, 0.5, 0.07);
    },
    close() { ctx?.close().catch(() => {}); ctx = null; },
  };
}
