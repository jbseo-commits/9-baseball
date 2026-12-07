// Original turn score. MIDI pitches for bass, sustained strings, and a four-note plucked motif.
const HARMONY = [
  { bass: 38, strings: [50, 57, 65], riff: [62, 69, 65, 64] }, // D minor
  { bass: 39, strings: [51, 58, 67], riff: [63, 70, 67, 65] }, // E-flat major
  { bass: 34, strings: [46, 53, 62], riff: [58, 65, 62, 60] }, // B-flat major
  { bass: 33, strings: [45, 55, 61], riff: [57, 64, 67, 61] }, // A7
];

const REPLIES = { counter: 'counter', counterCrit: 'counter', heavyCounter: 'counter', finisher: 'finisher', finisherCharge: 'rest' };

function accents(cues) {
  const strikes = [];
  const heard = new Set();
  for (const cue of cues) {
    if (cue.type === 'contact') {
      const kind = cue.pierceGuard ? 'guard' : cue.precise && cue.kind === 'parry' ? 'precise' : cue.kind;
      strikes.push({ t: cue.t, kind, red: cue.red });
    } else if (cue.type === 'sfx' && Object.hasOwn(REPLIES, cue.id)) {
      const kind = REPLIES[cue.id];
      // Heavy and ordinary counter sounds can describe the very same sword strike.
      const key = `${cue.t}:${kind}`;
      if (!heard.has(key)) strikes.push({ t: cue.t, kind });
      heard.add(key);
    }
  }
  return strikes;
}

/** Place musical downbeats on actual contacts and replies. Divide time between them into shorter notes. */
export function composeActionScore(cues, turn = 1) {
  const hits = accents(cues);
  if (!hits.length) return [];
  const score = [];
  const harmony = (index) => HARMONY[(turn - 1 + Math.floor(index / 2)) % HARMONY.length];
  const emit = (t, kind, notes, hold, drum, bass) => {
    score.push({ t: Math.round(t * 1000) / 1000, kind, notes, hold, drum, bass });
  };
  const between = (from, to, chord, step) => {
    const gap = to - from;
    const parts = gap >= 1.55 ? 4 : gap >= 0.88 ? 3 : gap >= 0.43 ? 2 : 1;
    const beat = gap / parts;
    for (let n = 1; n < parts; n++) {
      emit(from + beat * n, 'pickup', [chord.riff[(step + n) % 4]], beat * 0.68, n % 2 ? 'rim' : undefined);
    }
  };

  const first = hits[0].t;
  if (first >= 0.23) {
    const chord = harmony(0);
    const start = Math.max(0.08, first - 1.34);
    emit(start, 'intro', chord.strings, Math.min(0.88, (first - start) * 0.88), undefined, chord.bass);
    between(start, first, chord, 0);
  }

  let measure = 0;
  for (const [index, accent] of hits.entries()) {
    const { t, kind, red } = accent;
    const next = hits[index + 1];
    if (kind === 'rest') {
      emit(t, kind, [], 0);
      continue;
    }
    const chord = harmony(measure);
    const hold = Math.min(0.46, Math.max(0.08, ((next?.t ?? t + 0.65) - t) * 0.76));
    const phrase = chord.riff[measure % 4];
    if (kind === 'finisher') emit(t, kind, [50, 57, 62, 65, 69], 0.62, 'crash', 26);
    else if (kind === 'precise') emit(t, kind, [phrase, phrase + 12], hold, 'rim', chord.bass);
    else if (kind === 'parry') emit(t, kind, [phrase, chord.strings[1]], hold, 'rim', chord.bass);
    else if (kind === 'counter') emit(t, kind, chord.strings, hold, 'kick', chord.bass);
    else if (kind === 'evade') emit(t, kind, [phrase - 12], hold, 'rim');
    else if (kind === 'hit') emit(t, kind, [chord.bass + (red ? 13 : 1)], hold, 'kick', red ? 26 : chord.bass);
    else emit(t, kind, [chord.strings[measure % 2]], hold, 'kick', chord.bass);

    if (next && next.kind !== 'rest') between(t, next.t, chord, measure);
    if (kind !== 'counter') measure++;
  }
  return score;
}
