import sections from '../../assets/melee/sfx/combat.json';
import bank from '../../assets/melee/sfx/combat.mp3';

const variants = {
  hitBig: { clip: 'hit', rate: 0.84, gain: 1.24 },
  counterCrit: { clip: 'counter', rate: 0.9, gain: 1.21 },
};

// Rate of the principal sound, followed by the material of the secondary
// attack, its pitch, delay (s) and level. All layers use the same audio clock.
const accents = {
  hero:  [1, 'parry', 1.17, .028, .32],
  liv:   [1.06, 'slash', .76, .082, .38],
  karna: [.86, 'hit', .71, .013, .5],
  sera:  [.92, 'guardHeavy', .79, .023, .39],
  ines:  [1.15, 'counter', 1.27, .064, .41],
};

// Attack fundamental, release fundamental, length, level, delay (seconds).
// Keep enough upper harmonics to be audible over a small phone speaker.
const body = {
  hero: [184, 60, .143, .285, .004],
  liv: [148, 54, .232, .25, .021],
  karna: [136, 42, .286, .335, .003],
  ines: [239, 84, .112, .18, .006],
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
    play(id, at, { fighter, mastery, beat, step } = {}) {
      const variant = Object.hasOwn(variants, id) ? variants[id] : null;
      const key = variant?.clip ?? id;
      if (!buffer || !Object.hasOwn(sections, key)) return false;
      if (step && fighter === 'ines') {
        const slip = sample('slash', at, 1.34, .48);
        if (slip) sample('guard', at + .052, .81, .39);
        return slip;
      }
      const accent = accents[fighter];
      const martial = accent && key !== 'hit';
      const strike = ['counter', 'heavyCounter', 'finisher'].includes(key);
      const layer = martial && (key === 'finisher' || (mastery && (strike || key.startsWith('guard'))));
      const pitchStep = beat?.linked && key.startsWith('parry') ? Math.min(4, beat.order - 1)
        : beat && key.startsWith('guard') ? -2 : 0;
      const rate = (variant?.rate ?? 1) * (martial ? accent[0] : 1) * 2 ** (pitchStep / 12);
      const level = beat && !beat.last && beat.order > 1 ? .69 : layer ? .84 : variant?.gain ?? 1;
      // A lighter sword counter sits under the tail of its approach.
      // Leave the attack clear before the short metallic ring.
      const lightSword = mastery && fighter === 'hero' && id === 'counter';
      const ok = sample(key, at, rate, lightSword ? 1.08 : level);
      if (ok && mastery && strike) {
        if (body[fighter]) foundation(at, body[fighter]);
        // End the bright attack with a different material instead of a second hit.
        if (fighter === 'hero') sample('guard', at + .087, .56, .15);
        else if (fighter === 'liv') sample('hit', at + .127, .68, .24);
        else if (fighter === 'karna') sample('guardHeavy', at + .102, .6, .24);
        // Ines has a timed return swipe in her animation. Do not replay the
        // principal impact between her second blade and that return.
      }
      if (ok && layer) {
        const [, sound, pitch, delay, gain] = accent;
        sample(sound, at + (lightSword ? .052 : delay), pitch, lightSword ? .21 : gain);
        if (strike && key !== 'counter' && sound !== 'hit') sample('hit', at + .008, .65, .26);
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

  function foundation(at, [hi, lo, span, level, delay]) {
    if (!ctx.createOscillator) return;
    const t = at + delay;
    const src = ctx.createOscillator();
    const env = ctx.createGain();
    src.type = 'triangle';
    src.frequency.setValueAtTime(hi, t);
    src.frequency.exponentialRampToValueAtTime(lo, t + span * .47);
    env.gain.setValueAtTime(.0001, t);
    env.gain.linearRampToValueAtTime(level, t + .004);
    env.gain.exponentialRampToValueAtTime(.0001, t + span);
    src.connect(env).connect(output);
    const dispose = () => {
      src.disconnect();
      env.disconnect();
      active.delete(src);
    };
    active.set(src, dispose);
    src.onended = dispose;
    src.start(t);
    src.stop(t + span);
  }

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
