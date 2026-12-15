const LEVEL = 0.62;
const DUCK = {
  mastery: { level: .22, hold: .21 },
  parryPrecise: { level: 0.40, hold: 0.09 },
  heavyCounter: { level: 0.34, hold: 0.14 },
  finisherCharge: { level: 0.26, hold: 0.40 },
  finisher: { level: 0.18, hold: 0.32 },
};

/** One music loop for the lifetime of the battle's AudioContext. */
export function createBattleMusic(ctx, destination, url) {
  const mix = ctx.createGain();
  mix.gain.value = LEVEL;
  mix.connect(destination);
  const request = new AbortController();
  let loading = null;
  let source = null;
  let quietUntil = 0;
  let quietLevel = LEVEL;

  return {
    start() {
      if (request.signal.aborted) return;
      loading ??= fetch(url, { signal: request.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`Battle music HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((bytes) => request.signal.aborted ? null : ctx.decodeAudioData(bytes))
        .then((loop) => {
          if (!loop || request.signal.aborted) return;
          source = ctx.createBufferSource();
          source.buffer = loop;
          source.loop = true;
          source.connect(mix);
          source.start();
        })
        .catch(() => { /* A missing or unsupported recording leaves the combat sounds playable. */ });
      return loading;
    },
    duck(id, at = ctx.currentTime) {
      if (!source || !Object.hasOwn(DUCK, id)) return;
      const { level, hold } = DUCK[id];
      const t = ctx.currentTime;
      // Pre-roll the dip but count the full hold from the scheduled sound.
      // A softer cue cannot reopen the music during the main accent.
      quietLevel = t < quietUntil ? Math.min(quietLevel, level) : level;
      quietUntil = Math.max(quietUntil, Math.max(t, at) + hold);
      mix.gain.cancelScheduledValues(t);
      mix.gain.setTargetAtTime(quietLevel, t, 0.018);
      mix.gain.setTargetAtTime(LEVEL, quietUntil, 0.13);
    },
    reset() {
      if (!source) return;
      quietUntil = 0;
      quietLevel = LEVEL;
      mix.gain.cancelScheduledValues(ctx.currentTime);
      mix.gain.setTargetAtTime(LEVEL, ctx.currentTime, .035);
    },
    close() {
      if (request.signal.aborted) return;
      request.abort();
      source?.stop();
      source?.disconnect();
      source = null;
      mix.disconnect();
    },
  };
}
