// Keep the background score and the arena's ambience beneath metal, blade and body impacts.
import arenaTrack from '../../assets/melee/bgm/arena.mp3';
import deepTrack from '../../assets/melee/bgm/deep.mp3';
import bossTrack from '../../assets/melee/bgm/boss.mp3';
import campTrack from '../../assets/melee/bgm/camp.mp3';
import gateBed from '../../assets/melee/amb/gate.mp3';
import highBed from '../../assets/melee/amb/high.mp3';
import kilnBed from '../../assets/melee/amb/kiln.mp3';
import graveBed from '../../assets/melee/amb/grave.mp3';
import ashBed from '../../assets/melee/amb/ash.mp3';
import campBed from '../../assets/melee/amb/camp.mp3';
import { createBattleMusic } from './battle-music.js';
import { createCombatEffects } from './combat-effects.js';
import { soundScene } from './sound-scene.js';

const TRACKS = { arena: arenaTrack, deep: deepTrack, boss: bossTrack, camp: campTrack };
const BEDS = { gate: gateBed, high: highBed, kiln: kilnBed, grave: graveBed, ash: ashBed, camp: campBed };
const FIRST_BREATH = new Set(['firstBreath', 'firstPulse', 'firstEcho', 'firstInhale', 'firstExhale']);
// The bed sits about 14 dB under the score; without a score (prologue) it carries the scene.
const BED_LEVEL = 0.22;
const BED_SOLO = 0.3;
const MASTER_LEVEL = 0.55;
const SWAP_FADE = 0.9;

function bedDucks(level) {
  return {
    defiance: { level: level * .12, hold: .36 },
    finisherCharge: { level: level * .6, hold: .4 },
    finisher: { level: level * .35, hold: .5 },
  };
}

export function createSound({ bgm = true } = {}) {
  let ctx = null, master = null, verb = null, muted = false, bed = null;
  let music = null, effects = null, closed = false, unlocked = false;
  let scene = soundScene();
  const voices = new Map();
  let combatVoice = false;
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;

  function ensure() {
    if (!AC || closed) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER_LEVEL;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
      verb = ctx.createConvolver();
      verb.buffer = impulse(ctx, 1.6, 2.6);
      const vg = ctx.createGain();
      vg.gain.value = 0.32;
      verb.connect(vg).connect(master);
      effects = createCombatEffects(ctx, master);
      if (bgm) music = createBattleMusic(ctx, master, TRACKS[scene.track]);
    }
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && !hidden()) ctx.resume().catch(() => {});
    return ctx;
  }

  let paused = false;
  const hidden = () => paused || (typeof document !== 'undefined' && document.visibilityState === 'hidden');

  const audible = () => unlocked && !muted && !hidden();

  /** The arena's recorded ambience (rain, wind, fire), looped and faded in once audio is unlocked. */
  function startBed() {
    if (!ctx) return;
    if (!bed) {
      const level = bgm ? BED_LEVEL : BED_SOLO;
      bed = createBattleMusic(ctx, master, BEDS[scene.arena], { level, ducks: bedDucks(level), fadeIn: 1.8 });
    }
    bed.start();
  }

  /** Start whatever the scene asks for: the fighter's bank, the score and the bed. */
  function wake() {
    effects.prepare(scene.fighter);
    music?.start();
    startBed();
  }

  // Synth cues can include delayed landings. The loop and rain bypass this list.
  function voice(source, start, end) {
    source.onended = () => voices.delete(source);
    source.start(start);
    voices.set(source, combatVoice);
    source.stop(end);
  }

  function stopVoices(all = false) {
    for (const [source, combat] of voices) {
      if (!all && !combat) continue;
      voices.delete(source);
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    effects?.stop();
    music?.reset();
    bed?.reset();
  }

  function duck(id, mastery, at) {
    const impact = mastery && ['counter', 'counterCrit', 'heavyCounter'].includes(id);
    music?.duck(impact ? 'mastery' : id, at);
    bed?.duck(id, at);
  }

  /** Every combat cue carries the scene's fighter bank and enemy family. */
  const combat = (options) => ({ ...options, fighter: options?.fighter ?? scene.fighter, family: scene.family });

  const onVisibility = () => {
    if (!ctx) return;
    if (hidden()) {
      stopVoices(true);
      ctx.suspend().catch(() => {});
    }
    else {
      ctx.resume().catch(() => {});
      if (audible()) wake();
    }
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

  const noiseBuf = new Map();
  function noise(dur) {
    const key = Math.ceil(dur * 10);
    if (!noiseBuf.has(key)) {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * key / 10), ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf.set(key, b);
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf.get(key);
    return s;
  }

  function env(t, a, peak, d, node = ctx.createGain()) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return node;
  }

  function tone(t, { type = 'sine', f0, f1 = f0, a = 0.003, peak = 0.3, d = 0.2, send = 0 }) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
    const g = env(t, a, peak, d);
    o.connect(g).connect(master);
    if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s).connect(verb); }
    voice(o, t, t + a + d + 0.05);
  }

  function hiss(t, { type = 'bandpass', f0 = 1200, f1 = f0, q = 1, a = 0.002, peak = 0.3, d = 0.15, send = 0 }) {
    const s = noise(a + d + 0.1);
    const f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    const g = env(t, a, peak, d);
    s.connect(f).connect(g).connect(master);
    if (send) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg).connect(verb); }
    voice(s, t, t + a + d + 0.05);
  }

  function bell(t, base, { peak = 0.16, d = 0.6, send = 0.5 } = {}) {
    [[1, 1], [1.505, 0.6], [2.25, 0.4], [3.01, 0.25], [4.2, 0.15]].forEach(([r, k]) =>
      tone(t, { f0: base * r, peak: peak * k, d: d * (1.2 - r * 0.15), send }));
  }

  // A taut wire snapping, then the gate bell going out of tune. Keep the
  // knock's upper partial audible even on a phone with no bass response.
  function snap(t) {
    hiss(t, { type: 'highpass', f0: 3200, f1: 700, peak: .25, d: .058 });
    tone(t, { type: 'triangle', f0: 366, f1: 73, peak: .42, d: .14 });
    tone(t + .01, { f0: 122, f1: 40, peak: .48, d: .29 });
  }

  const SOUNDS = {
    // The existing sampled hit supplies the attack. The body or shell
    // gives way just after it. Keep a midrange edge on phone speakers.
    wound: (t, { force, deep }) => {
      tone(t + .012, { type: 'triangle', f0: 198, f1: 52, peak: .25 * force, d: .148 });
      hiss(t + .023, { f0: 1740, f1: 310, q: .8, peak: .31 * force, d: .088 });
      hiss(t + .071, { f0: 940, f1: 265, q: 1.9, peak: .16 * force, d: .115 });
      if (deep) {
        // A dry snap before the lower, wet part tears away.
        hiss(t + .038, { f0: 3460, f1: 840, q: 1.5, peak: .29 * force, a: .001, d: .042 });
        tone(t + .086, { type: 'triangle', f0: 258, f1: 62, peak: .17 * force, d: .12 });
        hiss(t + .119, { f0: 1260, f1: 175, q: 1.6, peak: .22 * force, d: .142 });
      }
    },
    fracture: (t, { force, deep }) => {
      tone(t + .012, { f0: 149, f1: 58, peak: .23 * force, d: .135 });
      hiss(t + .046, { f0: 2800, f1: 1250, q: 1.6, peak: .2 * force, d: .052 });
      tone(t + .084, { type: 'triangle', f0: 870, f1: 505, peak: .063 * force, d: .083 });
      if (deep) {
        hiss(t + .018, { f0: 3650, f1: 730, peak: .24 * force, d: .067 });
        tone(t + .128, { type: 'triangle', f0: 1327, f1: 1190, peak: .055 * force, d: .24, send: .21 });
      }
    },
    collapse: (t, { solid }) => {
      tone(t, { type: 'triangle', f0: 163, f1: 42, peak: .35, a: .004, d: .23 });
      hiss(t + .008, { f0: solid ? 3000 : 1120, f1: 177, peak: .36, d: .13 });
      hiss(t + .104, { f0: solid ? 4200 : 770, f1: solid ? 1800 : 340, q: 1.3, peak: .21, d: .17 });
    },
    defianceSnap: snap,
    defiance: (t, { fighter, reason }) => {
      snap(t);
      const fear = fighter === 'liv' && reason !== 'pride';
      for (const [f0, peak] of [[98, .17], [195, .094], [208, .078], [541, .049], [841, .023]]) {
        tone(t + .012, { f0, f1: f0 * (fear ? 1.18 : .63), peak, d: .76, send: .35 });
      }
      if (fear) {
        // An intake of breath breaks on a second heartbeat.
        hiss(t, { f0: 520, f1: 3100, q: 2, a: .23, d: .096, peak: .31, send: .26 });
        tone(t + .245, { type: 'triangle', f0: 154, f1: 57, peak: .36, d: .23 });
      } else if (fighter === 'liv') {
        // The same thorns snap outwards as she presses her advantage.
        hiss(t + .018, { f0: 950, f1: 3900, q: 1.6, peak: .38, d: .21, send: .14 });
        tone(t + .04, { type: 'triangle', f0: 275, f1: 548, peak: .17, d: .32, send: .15 });
      } else {
        hiss(t + .028, { f0: 2900, f1: 300, q: 1.7, peak: .42, d: .26, send: .28 });
        tone(t + .053, { type: 'sawtooth', f0: 157, f1: 35, peak: .105, d: .34, send: .18 });
      }
    },
    // The two tolls in the opening share one cast-bronze voice. The
    // handoff and the awakening must still make sense with audio muted.
    firstBreath: t => {
      for (const offset of [0, .63]) {
        tone(t + offset, { type: 'triangle', f0: 143, f1: 48, peak: .38, d: .24 });
        tone(t + offset + .155, { f0: 107, f1: 59, peak: .25, d: .17 });
      }
      hiss(t + .39, { f0: 610, f1: 1660, peak: .074, a: .41, d: .63, q: .77 });
    },
    firstToll: (t) => {
      hiss(t, { f0: 1400, f1: 700, q: .8, peak: .04, d: .07 });
      for (const [hz,peak,decay] of [[98,.086,1.95],[197,.098,1.8],[235,.075,1.15],[396,.051,1.3],[543,.042,.91],[841,.024,.48]]) {
        tone(t, { f0: hz, peak, d: decay, send: .18 });
      }
    },
    swordLift: (t) => {
      hiss(t, { f0:650, f1:2750, q:2, a:.045, peak:.055, d:.14 });
      bell(t+.12, 1210, { peak:.034, d:.51, send:.24 });
    },
    twinWheel: (t) => {
      // The first hammer hits the frame. Its partner answers inside the door.
      tone(t, { f0:106, f1:41, peak:.15, d:.34 });
      hiss(t, { f0:1760, f1:420, q:.85, peak:.065, d:.095 });
      tone(t+.38, { f0:132, f1:55, peak:.093, d:.22 });
      bell(t, 206, { peak: .074, d: .92, send: .22 });
      bell(t + .38, 311, { peak: .056, d: .68, send: .18 });
    },
    kilnBreath: (t) => {
      hiss(t, { type: 'lowpass', f0: 425, f1: 123, peak: .16, a: .1, d: .85 });
      tone(t, { f0: 95, f1: 56, peak: .12, a: .13, d: .8 });
    },
    cloth: (t) => hiss(t, { f0: 520, f1: 1100, q: .5, a: .06, peak: .045, d: .35 }),
    rope: (t) => { hiss(t, { f0: 320, f1: 760, q: 8, a: .1, peak: .06, d: .55 }); tone(t, { f0: 91, f1: 107, peak: .03, d: .5 }); },
    wood: (t) => { tone(t, { f0: 130, f1: 66, peak: .13, d: .2 }); hiss(t, { type: 'lowpass', f0: 720, peak: .07, d: .1 }); },
    woodHit: (t) => { tone(t, { f0: 180, f1: 70, peak: .24, d: .12 }); hiss(t, { type: 'lowpass', f0: 1800, peak: .16, d: .1 }); },
    doorOpen: (t) => { hiss(t, { f0: 220, f1: 490, q: 12, a: .2, peak: .065, d: .8 }); tone(t + .55, { f0: 100, f1: 56, peak: .07, d: .3 }); },
    glass: (t) => { tone(t, { f0: 1800, f1: 1760, peak: .035, d: .16, send: .15 }); tone(t, { f0: 2600, peak: .017, d: .12 }); },
    water: (t) => [0, .18, .39].forEach((v) => { tone(t + v, { f0: 380, f1: 170, peak: .035, d: .1 }); hiss(t + v, { f0: 800, q: .4, peak: .016, d: .12 }); }),
    doorKnock: (t) => [0, 0.22, 0.85].forEach((delay) => {
      tone(t + delay, { f0: 155, f1: 85, peak: 0.12, d: 0.08, send: 0.15 });
      hiss(t + delay, { type: 'lowpass', f0: 650, peak: 0.045, d: 0.035 });
    }),
    firstPulse: (t) => {
      tone(t, { f0: 113, f1: 46, a: .013, peak: .24, d: .26 });
      tone(t, { f0: 188, f1: 94, a: .009, peak: .054, d: .11 });
    },
    firstEcho: (t) => tone(t, { f0: 89, f1: 49, a: .012, peak: .14, d: .19 }),
    firstInhale: (t) => hiss(t, { f0: 420, f1: 1550, q: .88, a: .34, peak: .052, d: .78 }),
    firstExhale: (t) => hiss(t, { f0: 1180, f1: 360, q: .62, a: .08, peak: .044, d: .63 }),
    breath: (t) => hiss(t, { f0: 550, f1: 1100, q: 0.5, a: 0.4, peak: 0.035, d: 0.7 }),
    nock: (t) => hiss(t, { type: 'highpass', f0: 2600, peak: 0.08, d: 0.03 }),
    draw: (t) => hiss(t, { f0: 380, f1: 900, q: 6, a: 0.05, peak: 0.07, d: 0.2 }),
    loose: (t) => { tone(t, { type: 'triangle', f0: 190, f1: 120, peak: 0.22, d: 0.12 }); hiss(t, { type: 'highpass', f0: 3000, peak: 0.12, d: 0.02 }); hiss(t + 0.02, { f0: 900, f1: 2400, q: 1.5, peak: 0.1, d: 0.16 }); },
    looseHeavy: (t) => { tone(t, { type: 'triangle', f0: 130, f1: 70, peak: 0.32, d: 0.2 }); hiss(t, { f0: 600, f1: 2600, q: 1.2, peak: 0.2, d: 0.22, send: 0.2 }); },
    charge: (t) => { tone(t, { type: 'sawtooth', f0: 90, f1: 420, a: 0.5, peak: 0.07, d: 0.15 }); hiss(t, { f0: 400, f1: 3000, q: 4, a: 0.55, peak: 0.08, d: 0.08 }); },
    whoosh: (t) => hiss(t, { f0: 700, f1: 2600, q: 1.4, a: 0.02, peak: 0.16, d: 0.16 }),
    slash: (t) => { hiss(t, { f0: 1800, f1: 5200, q: 2, a: 0.01, peak: 0.22, d: 0.1 }); tone(t + 0.03, { type: 'sine', f0: 2600, f1: 1900, peak: 0.05, d: 0.18, send: 0.3 }); },
    hit: (t) => { tone(t, { f0: 130, f1: 48, peak: 0.5, d: 0.16 }); hiss(t, { type: 'lowpass', f0: 900, peak: 0.28, d: 0.07 }); },
    hitBig: (t) => { tone(t, { f0: 110, f1: 36, peak: 0.6, d: 0.32 }); tone(t, { type: 'square', f0: 70, f1: 40, peak: 0.12, d: 0.2 }); hiss(t, { type: 'lowpass', f0: 1400, f1: 300, peak: 0.36, d: 0.2, send: 0.2 }); },
    guard: (t) => { [820, 1243, 1975].forEach((f, i) => tone(t, { type: 'square', f0: f, f1: f * 0.97, peak: 0.05 / (i + 1), d: 0.12 })); hiss(t, { f0: 2200, q: 2, peak: 0.2, d: 0.05 }); tone(t, { f0: 160, f1: 90, peak: 0.25, d: 0.08 }); },
    guardHeavy: (t) => { [620, 930, 1480].forEach((f, i) => tone(t, { type: 'square', f0: f, f1: f * 0.95, peak: 0.07 / (i + 1), d: 0.2, send: 0.2 })); hiss(t, { f0: 1800, q: 1.4, peak: 0.28, d: 0.09 }); tone(t, { f0: 120, f1: 55, peak: 0.4, d: 0.16 }); },
    parry: (t) => { hiss(t, { type: 'highpass', f0: 4000, peak: 0.3, d: 0.03 }); bell(t, 1680, { peak: 0.2, d: 0.55, send: 0.6 }); tone(t, { f0: 220, f1: 110, peak: 0.2, d: 0.08 }); },
    parryPrecise: (t) => { hiss(t, { type: 'highpass', f0: 4200, peak: 0.34, d: 0.04 }); bell(t, 1760, { peak: 0.22, d: 0.8, send: 0.7 }); bell(t + 0.05, 2640, { peak: 0.1, d: 0.9, send: 0.8 }); tone(t, { f0: 200, f1: 90, peak: 0.25, d: 0.1 }); },
    counter: (t) => { hiss(t, { f0: 1500, q: 1.5, peak: 0.25, d: 0.08 }); tone(t, { f0: 150, f1: 60, peak: 0.35, d: 0.12 }); },
    counterCrit: (t) => { hiss(t, { f0: 1800, q: 1.2, peak: 0.32, d: 0.12, send: 0.2 }); tone(t, { f0: 140, f1: 45, peak: 0.45, d: 0.2 }); bell(t, 1320, { peak: 0.08, d: 0.5 }); },
    heavyCounter: (t) => { hiss(t, { f0: 2600, f1: 700, q: 1.1, a: 0.005, peak: 0.34, d: 0.16, send: 0.3 }); tone(t, { f0: 95, f1: 34, peak: 0.6, d: 0.3 }); tone(t, { type: 'square', f0: 62, f1: 40, peak: 0.1, d: 0.16 }); bell(t + 0.01, 1180, { peak: 0.1, d: 0.6, send: 0.5 }); },
    finisherCharge: (t) => { hiss(t, { f0: 200, f1: 4000, q: 3, a: 0.4, peak: 0.16, d: 0.05, send: 0.3 }); tone(t, { type: 'sawtooth', f0: 55, f1: 110, a: 0.4, peak: 0.1, d: 0.1 }); },
    finisher: (t) => { hiss(t, { f0: 3200, f1: 900, q: 1, a: 0.005, peak: 0.45, d: 0.25, send: 0.5 }); tone(t, { f0: 70, f1: 28, peak: 0.7, d: 0.6 }); bell(t + 0.02, 980, { peak: 0.14, d: 1.4, send: 0.9 }); },
    dash: (t) => { hiss(t, { f0: 500, f1: 1800, q: 1.2, a: 0.03, peak: 0.2, d: 0.22 }); tone(t + 0.36, { f0: 120, f1: 60, peak: 0.25, d: 0.1 }); },
    backstep: (t) => { hiss(t, { f0: 900, f1: 600, q: 1.5, peak: 0.1, d: 0.16 }); tone(t + 0.38, { f0: 110, f1: 60, peak: 0.18, d: 0.08 }); },
    thunder: (t) => hiss(t, { type: 'lowpass', f0: 220, f1: 60, q: 0.7, a: 0.25, peak: 0.22, d: 2.2, send: 0.4 }),
    victory: (t) => [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.12, { type: 'triangle', f0: f, peak: 0.14, d: 0.6, send: 0.5 })),
    defeat: (t) => [330, 262, 196].forEach((f, i) => tone(t + i * 0.22, { type: 'triangle', f0: f, f1: f * 0.98, peak: 0.12, d: 0.7, send: 0.5 })),
    link: (t) => {
      tone(t, { f0: 587.33, d: .19, peak: .064, send: .12 });
      tone(t + .032, { f0: 880, d: .24, peak: .046, send: .16 });
    },
    chord: (t) => [587.33, 880, 1174.66, 1479.98].forEach((f0, i) =>
      tone(t + i * .028, { f0, peak: .062 - i * .009, d: .34, send: .18 })),
    ui: (t) => tone(t, { type: 'square', f0: 880, f1: 660, peak: 0.04, d: 0.05 }),
    place: (t) => { tone(t, { type: 'triangle', f0: 520, f1: 780, peak: 0.08, d: 0.07 }); hiss(t, { type: 'highpass', f0: 3000, peak: 0.05, d: 0.02 }); },
    confirm: (t) => { tone(t, { type: 'triangle', f0: 330, f1: 660, peak: 0.12, d: 0.12 }); hiss(t, { f0: 800, f1: 2400, q: 1, peak: 0.08, d: 0.15 }); },
  };

  return {
    unlock() {
      if (!ensure()) return;
      unlocked = true;
      if (audible()) wake();
    },
    /** A battle names its fighter, arena and enemy; a change crosses the score and bed over. */
    setScene(next) {
      const was = scene;
      scene = soundScene(next);
      if (!ctx || closed) return;
      if (music && scene.track !== was.track) {
        music.close(SWAP_FADE);
        music = createBattleMusic(ctx, master, TRACKS[scene.track]);
      }
      if (bed && scene.arena !== was.arena) {
        bed.close(SWAP_FADE);
        bed = null;
      }
      if (audible()) wake();
    },
    // Output includes device buffering. Queue a sampled cue only if it can
    // still be cancelled by stopCombat. The synth fallback stays on the beat.
    scheduleStrike(id, until, options) {
      if (!ctx || muted || hidden() || ctx.state !== 'running') return false;
      const stamp = ctx.getOutputTimestamp?.();
      const lag = stamp?.contextTime > 0 && stamp.performanceTime > 0
        ? ctx.currentTime - stamp.contextTime - (performance.now() - stamp.performanceTime) / 1000
        : (ctx.baseLatency || 0) + (ctx.outputLatency || 0);
      // Include the following paint. Keep the lookahead short to avoid running
      // ahead of a slower renderer in a dense sequence of authored poses.
      const delay = until + .011 - Math.max(0, Math.min(.075, lag));
      if (delay > .033) return false;
      try {
        const at = ctx.currentTime + Math.max(0, delay);
        if (!effects.play(id, at, combat(options))) return false;
        duck(id, options?.mastery, at);
        return true;
      } catch { return false; }
    },
    setLinks(count) { music?.setLinks(count); },
    focus() { if (!muted && !hidden()) music?.duck('mastery'); },
    play(id, { delay = 0, fighter, mastery, beat, step, reason, force = 1, deep, solid } = {}) {
      if (muted || hidden() || !SOUNDS[id]) return;
      const c = ensure();
      if (!c) return;
      if (FIRST_BREATH.has(id) && c.state === 'suspended') return;
      const at = c.currentTime + 0.005 + delay;
      duck(id, mastery, at);
      try { if (effects.play(id, at, combat({ fighter, mastery, beat, step }))) return; } catch { /* the synth covers a dropped sample */ }
      // Stage cues supply a fighter. UI, weather and prologue cues do not.
      combatVoice = Boolean(fighter);
      try { SOUNDS[id](at, { fighter, reason, force, deep, solid }); } catch { /* a dropped sound never breaks the show */ }
      finally { combatVoice = false; }
    },
    stopCombat() { stopVoices(); },
    setPaused(value) { paused = value; onVisibility(); },
    setMuted(v) {
      muted = v;
      if (ctx) master.gain.setTargetAtTime(v ? 0 : MASTER_LEVEL, ctx.currentTime, 0.025);
      if (v) stopVoices(true);
      else if (ctx && audible()) wake();
    },
    get muted() { return muted; },
    get running() { return ctx?.state === 'running'; },
    close() {
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      closed = true;
      stopVoices(true);
      music?.close();
      bed?.close();
      effects?.close();
      bed = null;
      ctx?.close?.(); ctx = null;
    },
  };
}

function impulse(ctx, seconds, decay) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decay;
  }
  return b;
}
