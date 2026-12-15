import sections from '../../assets/melee/sfx/combat.json';
import bank from '../../assets/melee/sfx/combat.mp3';

const variants = {
  hitBig: { clip: 'hit', rate: 0.84, gain: 1.24 },
  counterCrit: { clip: 'counter', rate: 0.9, gain: 1.21 },
};

// Rate of the principal sound, followed by the material of the secondary
// attack, its pitch, delay (s) and level. All layers use the same audio clock.
const accents = {
  hero:  [1, 'parry', 1.09, .018, .27],
  liv:   [1.06, 'slash', .78, .041, .38],
  karna: [.86, 'hit', .71, .013, .5],
  sera:  [.92, 'guardHeavy', .79, .023, .39],
  ines:  [1.15, 'counter', 1.27, .064, .41],
};

/** The bank shares the battle's AudioContext. Cue playback never waits for it to load. */
export function createCombatEffects(ctx, output) {
  const request = new AbortController();
  const active = new Map();
  let loading, buffer;

  function stop() {
    for (const [source, dispose] of active) {
      source.onended = null;
      source.stop();
      dispose();
    }
  }

  return {
    prepare() {
      if (request.signal.aborted) return;
      loading ??= fetch(bank, { signal: request.signal })
        .then((response) => response.ok ? response.arrayBuffer() : null)
        .then((bytes) => bytes && !request.signal.aborted ? ctx.decodeAudioData(bytes) : null)
        .then((decoded) => { if (!request.signal.aborted) buffer = decoded; })
        .catch(() => { /* Combat cues use the local fallback if samples fail to load. */ });
      return loading;
    },
    play(id, at, { fighter, mastery, beat } = {}) {
      const variant = Object.hasOwn(variants, id) ? variants[id] : null;
      const key = variant?.clip ?? id;
      if (!buffer || !Object.hasOwn(sections, key)) return false;
      const accent = accents[fighter];
      const martial = accent && key !== 'hit';
      const strike = ['counter', 'heavyCounter', 'finisher'].includes(key);
      const layer = martial && (key === 'finisher' || (mastery && (strike || key.startsWith('guard'))));
      const pitchStep = beat?.linked && key.startsWith('parry') ? Math.min(4, beat.order - 1)
        : beat && key.startsWith('guard') ? -2 : 0;
      const rate = (variant?.rate ?? 1) * (martial ? accent[0] : 1) * 2 ** (pitchStep / 12);
      const level = beat && !beat.last && beat.order > 1 ? .69 : layer ? .84 : variant?.gain ?? 1;
      const ok = sample(key, at, rate, level);
      if (ok && mastery && strike) sample(key, at + .106, rate * .72, .16);
      if (ok && layer) {
        const [, sound, pitch, delay, gain] = accent;
        sample(sound, at + delay, pitch, gain);
        if (strike && key !== 'counter') sample('hit', at + .008, .65, .26);
      }
      return ok;
    },
    stop,
    close() {
      request.abort();
      stop();
      buffer = null;
    },
  };

  function sample(key, at, rate, level) {
    const [start, duration] = sections[key];
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = level === 1 ? null : ctx.createGain();
    source.playbackRate.value = rate;
    if (gain) {
      gain.gain.value = level;
      source.connect(gain).connect(output);
    } else source.connect(output);
    const dispose = () => {
      source.disconnect();
      gain?.disconnect();
      active.delete(source);
    };
    source.onended = dispose;
    try {
      source.start(at, start, duration);
    } catch {
      dispose();
      return false;
    }
    active.set(source, dispose);
    return true;
  }
}
