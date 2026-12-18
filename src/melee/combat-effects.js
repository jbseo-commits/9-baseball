import sections from '../../assets/melee/sfx/combat.json';
import core from '../../assets/melee/sfx/combat.mp3';
import hero from '../../assets/melee/sfx/fighter-hero.mp3';
import karna from '../../assets/melee/sfx/fighter-karna.mp3';
import sera from '../../assets/melee/sfx/fighter-sera.mp3';
import ines from '../../assets/melee/sfx/fighter-ines.mp3';
import liv from '../../assets/melee/sfx/fighter-liv.mp3';

// combat.json: { bank: { cue: [[start, duration], ...] } }. Each cue keeps 2-3 takes that
// play in turn. A fighter's bank records its own weapon; the core bank covers everything else.
const BANKS = { core, hero, karna, sera, ines, liv };

// Pitch for a weapon cue the fighter's bank does not record, then the second material
// layered on finishers and mastery strikes: sound, pitch, delay (s), level.
// All layers use the same audio clock. Nothing rises far above the dark-voiced banks:
// the lighter weapons sit at most two semitones up.
const accents = {
  hero:  [1, 'parry', 1.04, .028, .32],
  liv:   [.94, 'slash', .76, .082, .38],
  karna: [.86, 'hit', .71, .013, .5],
  sera:  [.92, 'guardHeavy', .79, .023, .39],
  ines:  [1.02, 'counter', 1.12, .064, .41],
};

// Attack fundamental, release fundamental, length, level, delay (seconds).
// Keep enough upper harmonics to be audible over a small phone speaker.
const body = {
  hero: [184, 60, .143, .285, .004],
  liv: [148, 54, .232, .25, .021],
  karna: [136, 42, .286, .335, .003],
  ines: [239, 84, .112, .18, .006],
};

// A mastery strike ends its bright attack with a different material instead of a second hit:
// core sound, delay (s), pitch, level. Ines has a timed return swipe in her animation instead.
const tails = {
  hero: ['guard', .087, .56, .15],
  liv: ['hit', .127, .68, .24],
  karna: ['guardHeavy', .102, .6, .24],
};

const MARTIAL = new Set(['slash', 'whoosh', 'guard', 'guardHeavy', 'parry', 'parryPrecise',
  'counter', 'counterCrit', 'heavyCounter', 'finisherCharge', 'finisher']);
const STRIKES = new Set(['counter', 'counterCrit', 'heavyCounter', 'finisher']);
const SHOTS = new Set(['loose', 'looseHeavy']);
const CONTACTS = new Set([...STRIKES, 'guard', 'guardHeavy', 'parry', 'parryPrecise', 'hit', 'hitBig']);

/** The banks share the battle's AudioContext. Cue playback never waits for them to load. */
export function createCombatEffects(ctx, output) {
  const request = new AbortController();
  const active = new Map();
  const ringing = new Map();
  const banks = new Map();
  const turns = new Map();
  let parryAt = -Infinity;

  function load(name) {
    if (request.signal.aborted || !Object.hasOwn(BANKS, name)) return undefined;
    let bank = banks.get(name);
    if (!bank) {
      bank = { buffer: null };
      bank.loading = fetch(BANKS[name], { signal: request.signal })
        .then((response) => response.ok ? response.arrayBuffer() : null)
        .then((bytes) => bytes && !request.signal.aborted ? ctx.decodeAudioData(bytes) : null)
        .then((decoded) => { if (!request.signal.aborted) bank.buffer = decoded; })
        .catch(() => { /* Combat cues use the local fallback if samples fail to load. */ });
      banks.set(name, bank);
    }
    return bank.loading;
  }

  /** The fighter's own take if its bank has one, else the core take; takes rotate per bank. */
  function pick(id, fighter) {
    for (const name of [fighter, 'core']) {
      const buffer = name && banks.get(name)?.buffer;
      const takes = buffer && Object.hasOwn(sections, name) && Object.hasOwn(sections[name], id) ? sections[name][id] : null;
      if (!takes?.length) continue;
      const turn = `${name}:${id}`;
      const n = turns.get(turn) ?? 0;
      turns.set(turn, n + 1);
      return { buffer, section: takes[n % takes.length], own: name !== 'core' };
    }
    return null;
  }

  function stop() {
    parryAt = -Infinity;
    for (const [source, dispose] of active) {
      source.onended = null;
      source.stop();
      dispose();
    }
  }

  // Some releases have a second peak 400ms later. Let a new contact
  // take the foreground, keeping every layer of its own attack together.
  function clearForContact(at) {
    const start = Math.max(ctx.currentTime, at - .006);
    for (const [gain, voice] of ringing) {
      if (at - voice.at < .045) continue;
      ringing.delete(gain);
      if (voice.end > at) gain.setTargetAtTime(voice.level, start, .007);
    }
  }

  return {
    prepare(fighter) {
      if (request.signal.aborted) return undefined;
      return Promise.all([load('core'), fighter && load(fighter)]);
    },
    play(id, at, { fighter, family, mastery, beat, step } = {}) {
      if (step && fighter === 'ines') {
        // The shadow landing: a light blade slip, then a soft step. No enemy hit.
        const slip = pick('slash', fighter);
        if (!slip || !sample(slip, at, slip.own ? 1 : 1.34, .48)) return false;
        const land = pick('guard', null);
        if (land) sample(land, at + .052, .81, .39);
        return true;
      }
      const main = pick(id, fighter);
      if (!main) return false;
      const accent = Object.hasOwn(accents, fighter) ? accents[fighter] : null;
      const martial = accent && MARTIAL.has(id);
      const strike = STRIKES.has(id);
      const layer = martial && (id === 'finisher' || (mastery && (strike || id.startsWith('guard'))));
      const contact = CONTACTS.has(id);
      const tailLevel = SHOTS.has(id) || id === 'slash' || id === 'whoosh' ? .25 : contact ? .45 : 0;
      const playTake = (take, when, pitch, gain, settle) => sample(take, when, pitch, gain, at, tailLevel, settle);
      const pitchStep = beat?.linked && id.startsWith('parry') ? Math.min(4, beat.order - 1)
        : beat && id.startsWith('guard') ? -2 : 0;
      const rate = (martial && !main.own ? accent[0] : 1) * 2 ** (pitchStep / 12);
      const middle = beat && !beat.last && beat.order > 1;
      // A close riposte has only 50–65ms between the swish and contact.
      // Keep the swish below the blade, without softening standalone slashes.
      const swish = id === 'slash' && !mastery && at >= parryAt && at - parryAt < .24;
      const level = swish ? .62 : middle ? .69 : layer ? .84 : 1;
      // The heavy release is still loud 90ms later at the catch. Preserve
      // its onset and the full attack of a precise catch even mid-volley.
      const precise = middle && id === 'parryPrecise';
      const settle = id === 'looseHeavy' ? .48 : precise ? level : undefined;
      // A lighter sword counter sits under the tail of its approach.
      // Leave the attack clear before the short metallic ring.
      const lightSword = mastery && fighter === 'hero' && id === 'counter';
      if (!playTake(main, at, rate, lightSword ? 1.08 : precise ? 1 : level, settle)) return false;
      if (contact) {
        parryAt = id.startsWith('parry') ? at : -Infinity;
        clearForContact(at);
      }
      if (mastery && strike) {
        if (Object.hasOwn(body, fighter)) foundation(at, body[fighter]);
        if (Object.hasOwn(tails, fighter)) {
          const [sound, delay, pitch, gain] = tails[fighter];
          const tail = pick(sound, null);
          if (tail) playTake(tail, at + delay, pitch, gain);
        }
      }
      if (layer) {
        const [, sound, pitch, delay, gain] = accent;
        const second = pick(sound, fighter);
        if (second) playTake(second, at + (lightSword ? .052 : delay), pitch, lightSword ? .21 : gain);
        const thud = strike && id !== 'counter' && sound !== 'hit' && pick('hit', null);
        if (thud) playTake(thud, at + .008, .65, .26);
      }
      // The enemy family's material: its shot leaving, or its body taking the counter.
      const material = family && (SHOTS.has(id) ? `shot.${family}` : strike ? `struck.${family}` : null);
      const struck = material && pick(material, null);
      if (struck) playTake(struck, at + (SHOTS.has(id) ? .012 : 0), 1, SHOTS.has(id) ? .62 : .55);
      return true;
    },
    stop,
    close() {
      request.abort();
      stop();
      banks.clear();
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

  function sample({ buffer, section: [start, duration] }, at, rate, level, cueTime, tailLevel, settle) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = level === 1 && !tailLevel ? null : ctx.createGain();
    source.playbackRate.value = rate;
    if (gain) {
      gain.gain.value = level;
      if (settle != null) gain.gain.setTargetAtTime(settle, at + .035, .01);
      source.connect(gain).connect(output);
    } else source.connect(output);
    const dispose = () => {
      source.disconnect();
      gain?.disconnect();
      if (tailLevel) ringing.delete(gain.gain);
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
    if (tailLevel) ringing.set(gain.gain, { at: cueTime, end: at + duration / rate, level: level * tailLevel });
    return true;
  }
}
