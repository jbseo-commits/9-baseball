import sections from '../../assets/melee/sfx/combat.json';
import bank from '../../assets/melee/sfx/combat.mp3';

const variants = {
  hitBig: { clip: 'hit', rate: 0.84, gain: 1.24 },
  counterCrit: { clip: 'counter', rate: 0.9, gain: 1.21 },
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
    play(id, at) {
      const variant = Object.hasOwn(variants, id) ? variants[id] : null;
      const key = variant?.clip ?? id;
      if (!buffer || !Object.hasOwn(sections, key)) return false;
      const [start, duration] = sections[key];
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = variant ? ctx.createGain() : null;
      if (gain) {
        source.playbackRate.value = variant.rate;
        gain.gain.value = variant.gain;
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
    },
    stop,
    close() {
      request.abort();
      stop();
      buffer = null;
    },
  };
}
