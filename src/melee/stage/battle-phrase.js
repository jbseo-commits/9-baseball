// A turn may have several payoffs. Score the actual results once, after
// compilation. Never project an outcome onto the nine-zone planning view.
const unit = n => Math.max(0, Math.min(1, n));
const ease = n => unit(n) ** 2 * (3 - 2 * unit(n));

export function battlePhrases(cues, fighter, reducedMotion) {
  if (reducedMotion || !['hero', 'liv'].includes(fighter)) return [];
  const phrases = [];
  let cut;
  for (const c of cues) {
    if (c.type === 'cutPass') cut = c;
    let kind, strength, wind, tail;
    if (c.type === 'fx' && c.fx === 'cutContact' && cut && !cut.miss) {
      if (cut.linked || cut.power === 3) {
        kind = 'cut';
        strength = cut.linked ? .84 : .54;
        wind = Math.min(.30, cut.land);
        tail = cut.linked ? .52 : .36;
      }
      cut = null;
    } else if (c.type === 'exchangeCut' && c.last && c.swing) {
      kind = 'riposte';
      strength = .71;
      wind = .10;
      tail = .38;
    } else if (c.type === 'exchangeCut' && c.last && c.reflected) {
      kind = 'volley';
      strength = c.intensity >= 3 ? .75 : .52;
      wind = .2;
      tail = .44;
    } else if (c.type === 'fx' && c.flourish) {
      kind = c.flourish === 'strike' ? 'mastery' : 'support';
      strength = kind === 'support' ? .63 : c.lethal ? 1.12 : 1;
      wind = .32;
      tail = kind === 'support' ? .45 : .62;
    } else if (c.type === 'accent' && c.kind === 'finisher') {
      kind = 'finisher';
      strength = 1.08;
      wind = .19;
      tail = .76;
    }
    if (!kind) continue;
    const previous = phrases.at(-1);
    // A second move borrows the previous one's release. Keep the first
    // contact intact, including in the accelerated player.
    const begin = Math.max(c.t - wind, previous ? previous.at + .13 : 0);
    if (previous && begin < previous.end) previous.end = begin;
    phrases.push({ at: c.t, begin, end: c.t + tail, strength, kind });
  }
  const plan = cues.find(c => c.type === 'camera' && c.mode === 'plan');
  if (plan && phrases.length) phrases.at(-1).end = Math.min(phrases.at(-1).end, plan.t);
  return phrases;
}

export function readPhrase(phrases, time) {
  const beat = phrases?.find(b => time >= b.begin && time < b.end);
  if (!beat) return null;
  const { at, begin, end, kind, strength } = beat;
  const age = time - at;
  const wind = ease((time - begin) / Math.max(.001, at - begin));
  const fade = 1 - ease((age - .085) / Math.max(.001, end - at - .085));
  const gather = wind * (1 - ease((age + .08) / .12));
  const drive = ease((age + .095) / .113) * fade;
  const light = age < 0 ? 0 : (1 - ease(age / .205)) * fade;
  return { beat, kind, age, strength, gather, drive, light, fade,
    shade: Math.min(.81, strength * (.63 * gather + .69 * drive)) };
}

// The next step begins on the planted heel. Preserve the original solved
// contact and final foot positions, also on a skip or a fractional tick.
export function loadDistance(cut, elapsed, lane) {
  if (!cut?.linked || elapsed <= 0 || elapsed >= cut.land) return 0;
  const load = ease(elapsed / cut.wind) * (1 - ease((elapsed - cut.wind) / (cut.land - cut.wind)));
  return (lane === 'close' ? 33 : lane === 'mid' ? 26 : 14) * load;
}

export function followPhrase(phrase, hook) {
  const { strength, gather, drive, kind } = phrase;
  const quiet = kind === 'support';
  const reverse = kind === 'finisher';
  const pull = quiet ? .035 : .085;
  const opening = kind === 'volley' ? .15 : kind === 'riposte' ? .135 : kind === 'mastery' ? .05 : 0;
  return {
    zoom: 1 + strength * (opening * drive - pull * gather),
    pan: strength * (-13 * gather + (quiet ? -4 : reverse || kind === 'volley' ? 24 : 10) * drive),
    pitch: strength * ((hook ? 5 : -3) * drive + 4 * gather),
  };
}
