const LEVEL = 0.62;
const DUCK = {
  defiance: { level: .09, hold: .38 },
  mastery: { level: .22, hold: .21 },
  parryPrecise: { level: 0.40, hold: 0.09 },
  heavyCounter: { level: 0.34, hold: 0.14 },
  finisherCharge: { level: 0.26, hold: 0.40 },
  finisher: { level: 0.18, hold: 0.32 },
};

/**
 * One recorded loop for the lifetime of the battle's AudioContext: the score, or an arena's
 * ambience bed (its own level and ducks, faded in). close(fade) lets a scene change cross over.
 */
export function createBattleMusic(ctx, destination, url, { level = LEVEL, ducks = DUCK, fadeIn = 0 } = {}) {
  const mix = ctx.createGain();
  mix.gain.value = fadeIn ? 0 : level;
  mix.connect(destination);
  const request = new AbortController();
  let loading = null;
  let source = null;
  let quietUntil = 0;
  let quietLevel = level;
  let scoreLevel = level;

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
          if (fadeIn) mix.gain.setTargetAtTime(level, ctx.currentTime, fadeIn / 3);
        })
        .catch(() => { /* A missing or unsupported recording leaves the combat sounds playable. */ });
      return loading;
    },
    setLinks(count) {
      const next = level * (1 + Math.min(2, count) * .06);
      if (next === scoreLevel || request.signal.aborted) return;
      scoreLevel = next;
      // Never lift a scheduled hit dip. Only change its eventual return level.
      const t = Math.max(ctx.currentTime, quietUntil);
      mix.gain.cancelScheduledValues(t);
      mix.gain.setTargetAtTime(scoreLevel, t, .16);
    },
    duck(id, at = ctx.currentTime) {
      if (!source || !Object.hasOwn(ducks, id)) return;
      const { level: low, hold } = ducks[id];
      const t = ctx.currentTime;
      // Pre-roll the dip but count the full hold from the scheduled sound.
      // A softer cue cannot reopen the music during the main accent.
      quietLevel = t < quietUntil ? Math.min(quietLevel, low) : low;
      quietUntil = Math.max(quietUntil, Math.max(t, at) + hold);
      mix.gain.cancelScheduledValues(t);
      mix.gain.setTargetAtTime(quietLevel, t, 0.018);
      mix.gain.setTargetAtTime(scoreLevel, quietUntil, 0.13);
    },
    reset() {
      scoreLevel = level;
      if (!source) return;
      quietUntil = 0;
      quietLevel = level;
      mix.gain.cancelScheduledValues(ctx.currentTime);
      mix.gain.setTargetAtTime(level, ctx.currentTime, .035);
    },
    close(fade = 0) {
      if (request.signal.aborted) return;
      request.abort();
      const playing = source;
      source = null;
      if (playing && fade > 0) {
        const t = ctx.currentTime;
        mix.gain.cancelScheduledValues(t);
        mix.gain.setTargetAtTime(0, t, fade / 4);
        playing.onended = () => { playing.disconnect(); mix.disconnect(); };
        try { playing.stop(t + fade); return; } catch { /* stop it now below */ }
      }
      try { playing?.stop(); } catch { /* already stopped */ }
      playing?.disconnect();
      mix.disconnect();
    },
  };
}
