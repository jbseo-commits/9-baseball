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
const accents = {
  hero:  [1, 'parry', 1.09, .018, .27],
  liv:   [1.06, 'slash', .78, .041, .38],
  karna: [.86, 'hit', .71, .013, .5],
  sera:  [.92, 'guardHeavy', .79, .023, .39],
  ines:  [1.15, 'counter', 1.27, .064, .41],
};
const MARTIAL = new Set(['slash', 'whoosh', 'guard', 'guardHeavy', 'parry', 'parryPrecise',
  'counter', 'counterCrit', 'heavyCounter', 'finisherCharge', 'finisher']);
const STRIKES = new Set(['counter', 'counterCrit', 'heavyCounter', 'finisher']);
const SHOTS = new Set(['loose', 'looseHeavy']);

/** The banks share the battle's AudioContext. Cue playback never waits for them to load. */
export function createCombatEffects(ctx, output) {
  const request = new AbortController();
  const active = new Map();
  const banks = new Map();
  const turns = new Map();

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
    for (const [source, dispose] of active) {
      source.onended = null;
      source.stop();
      dispose();
    }
  }

  return {
    prepare(fighter) {
      if (request.signal.aborted) return undefined;
      return Promise.all([load('core'), fighter && load(fighter)]);
    },
    play(id, at, { fighter, family, mastery, beat } = {}) {
      const main = pick(id, fighter);
      if (!main) return false;
      const accent = Object.hasOwn(accents, fighter) ? accents[fighter] : null;
      const martial = accent && MARTIAL.has(id);
      const strike = STRIKES.has(id);
      const layer = martial && (id === 'finisher' || (mastery && (strike || id.startsWith('guard'))));
      const pitchStep = beat?.linked && id.startsWith('parry') ? Math.min(4, beat.order - 1)
        : beat && id.startsWith('guard') ? -2 : 0;
      const rate = (martial && !main.own ? accent[0] : 1) * 2 ** (pitchStep / 12);
      const level = beat && !beat.last && beat.order > 1 ? .69 : layer ? .84 : 1;
      if (!sample(main, at, rate, level)) return false;
      if (mastery && strike) sample(main, at + .106, rate * .72, .16);
      if (layer) {
        const [, sound, pitch, delay, gain] = accent;
        const second = pick(sound, fighter);
        if (second) sample(second, at + delay, pitch, gain);
      }
      // The enemy family's material: its shot leaving, or its body taking the counter.
      const material = family && (SHOTS.has(id) ? `shot.${family}` : strike ? `struck.${family}` : null);
      const struck = material && pick(material, null);
      if (struck) sample(struck, at + (SHOTS.has(id) ? .012 : 0), 1, SHOTS.has(id) ? .62 : .55);
      return true;
    },
    stop,
    close() {
      request.abort();
      stop();
      banks.clear();
    },
  };

  function sample({ buffer, section: [start, duration] }, at, rate, level) {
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
