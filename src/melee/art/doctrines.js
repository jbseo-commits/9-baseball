import bodies from '../../../assets/melee/turns/body.json';
import turns from '../../../assets/melee/turns/pivot.json';
import turnUrl from '../../../assets/melee/turns/pivot.png';
import stepUrl from '../../../assets/melee/turns/steps.png';
import steps from '../../../assets/melee/turns/steps.json';
import contactsByCel from '../../../assets/melee/turns/contacts.json';
import { registerEntry } from './entry-art.js';
import swordBody from '../../../assets/melee/final-nine/hero-body.json';
import { livTechnique } from './liv.js';
import livDoctrine from '../../../assets/melee/liv-motion/liv-doctrine.png';
import livMastery from '../../../assets/melee/liv-motion/liv-mastery.png';
import { doctrinePose, masteryPose } from '../stage/technique-motion.js';
import manifest from '../../../assets/melee/doctrines/manifest.json';
import masteries from '../../../assets/melee/masteries/manifest.json';
import variants from '../../../assets/melee/actions-v2/masteries/manifest.json';
import inesExchange from '../../../assets/melee/ines-exchange/ines.json';
import inesAtlas from '../../../assets/melee/ines-exchange/ines.webp';

const atlases = import.meta.glob(['../../../assets/melee/doctrines/*.webp', '!../../../assets/melee/doctrines/liv.webp'], { eager: true, import: 'default', query: '?url' });
const texture = (id) => id === 'liv' ? livDoctrine : atlases[`../../../assets/melee/doctrines/${id}.webp`];

// Mastery cels ship from actions-v2/masteries: build.py packs each fighter's base mastery cels (rows 0-1) with its
// authored variants (actions-v2/<fighter>-<move>), so the base masteries/*.webp sheets are sources, not runtime art.
const masteryAtlases = import.meta.glob(['../../../assets/melee/actions-v2/masteries/*.webp', '!../../../assets/melee/actions-v2/masteries/liv.webp'], { eager: true, import: 'default', query: '?url' });
const masteryTexture = (id) => id === 'liv' ? livMastery : masteryAtlases[`../../../assets/melee/actions-v2/masteries/${id}.webp`];
// Four holds in ms: back three-quarter, back, low extension and front coil.
// A plant is scheduled separately. The pair of cel indices only replaces the
// load, so a card preview and the live actor share the very same atlas slots.
// Never change authored contact cels, their offsets in time or the recovery.
const entries = {
  // A forward drive raises the point. The second step stays over the bent leg.
  'scarfBreak-breach': { holds: [47, 44, 49, 67], load: [0, 1] },
  'scarfBreak-tempo':  { holds: [58, 48, 84, 53], load: [7, 0] },
  'ironPoint-crush':   { holds: [79, 62, 49, 88], load: [7, 5] },
  'ironPoint-rip':     { holds: [55, 49, 69, 47], load: [4, 0] },

  // Carry the axe overhead into the heavy drop. Keep the haft across the
  // chest for a brace and lift from the low grip for its moving variation.
  'emberHew-crush': { holds: [74, 98, 84, 104], load: [1, 10] },
  'emberHew-rip':   { holds: [72, 84, 58, 63], load: [0, 1] },
  'haftBrace-guard': { holds: [96, 78, 78, 116], load: [7, 6] },
  'haftBrace-tempo': { holds: [65, 60, 66, 74], load: [10, 5] },

  // The wall settles on the front leg. Both charges transfer weight to the
  // rear boot on cel 5, with the fast drive already leaning into the shield.
  'shieldHold-guard':  { holds: [77, 58, 67, 135], load: [2, 1] },
  'shieldHold-tempo':  { holds: [70, 53, 75, 66], load: [15, 1] },
  'shieldRush-breach': { holds: [51, 47, 52, 57], load: [4, 5] },
  'shieldRush-tempo':  { holds: [59, 72, 68, 44], load: [7, 5] },

  // Preserve both quick knife contacts. Start the return cut with crossed
  // hands, and let the evasion rise out of the previous low catch.
  'crossRiposte-rip':     { holds: [42, 41, 44, 48], load: [7, 12] },
  'crossRiposte-retreat': { holds: [50, 64, 53, 42], load: [0, 14] },
  'shadowStep-breach':    { holds: [46, 43, 58, 47], load: [4, 5] },
  'shadowStep-guard':     { holds: [53, 54, 65, 69], load: [6, 5] },

  // The sweep winds up around the waist. The rising hook passes close to
  // the ground before its upward arc, and the bind takes a shorter path.
  'hookReap-crush':   { holds: [62, 64, 103, 57], load: [12, 1] },
  'hookReap-rip':     { holds: [48, 52, 49, 61], load: [14, 2] },
  'hookBind-guard':   { holds: [76, 62, 67, 102], load: [10, 1] },
  'hookBind-retreat': { holds: [65, 109, 55, 45], load: [12, 5] },
};

const masteryPacks = Object.fromEntries(Object.entries(masteries).map(([id, pack]) => {
  const extra = variants.fighters[id];
  if (!extra) return [id, pack];
  const moves = { ...pack.moves, ...extra.moves };
  for (const [kind, move] of Object.entries(extra.moves)) {
    const load = entries[kind]?.load;
    if (!load) continue;
    const frames = move.frames.map((frame, i) => {
      if (i >= move.active || i >= load.length) return frame;
      const slot = load[i];
      return { ...frame, at: [(slot % 4) * pack.cell, Math.floor(slot / 4) * pack.cell] };
    });
    moves[kind] = { ...move, frames };
  }
  return [id, { ...pack, rows: extra.rows, moves }];
}));
const masteryPack = (id) => masteryPacks[id];

export function doctrineCel(fighter, kind, index, mastery = false) {
  const pack = mastery ? masteryPack(fighter) : manifest[fighter];
  const record = pack?.moves[kind];
  if (record) {
    const [x, y] = record.frames[index ?? record.active].at;
    return { url: mastery ? masteryTexture(fighter) : texture(fighter), x, y, columns: 4, rows: pack.rows ?? Object.keys(pack.moves).length };
  }
  if (!mastery && fighter === 'ines' && kind === 'crossRiposte') {
    const cell = inesExchange.clips['riposte-cross'][index ?? 4];
    const [x, y] = inesExchange.row.frames[cell];
    return { url: inesAtlas, x, y, columns: 7, rows: 12 };
  }
  return null;
}

// Back three-quarter, back, low extension, front coil. Hold the heavy kit longer.
const turnSeconds = {
  hero: [.072, .068, .064, .074],
  karna: [.104, .094, .088, .078],
  sera: [.085, .078, .066, .09],
  ines: [.056, .055, .056, .06],
  liv: [.092, .075, .079, .07],
};

export function withDoctrineArt(art) {
  const packs = [
    { pack: manifest[art.id], pose: doctrinePose, sheet: 'doctrine' },
    { pack: masteryPack(art.id), pose: masteryPose, sheet: 'mastery' },
  ];
  const clips = new Map();
  const contacts = {};
  const frames = [];
  const sockets = art.socketsStart('hero-ready');
  const motionSockets = new Map();
  const byName = new Map();
  const masteryMotion = {};
  const landmarks = contactsByCel[art.id];
  const posesByName = {};
  const forms = { clips, frames, motionSockets, posesByName, byName, sockets };
  const passing = steps[art.id];
  // The old narrow rear stance and the low extension were a single cut.
  // Give the foot time to open and the leading hand time to change sides.
  const stride = art.id === 'karna' ? .068 : art.id === 'ines' ? .046 : .055;
  const turnRow = 'technique-turn';
  const turnPoints = turns[art.id].map(({ at: [x, y], sockets: body }, i) => {
    const name = 'hero-turn-' + i;
    const frame = { i, x, y, d: turnSeconds[art.id][i] };
    const sole = landmarks.pivot[i];
    posesByName[name] = { sole, edges: turns[art.id][i].edges,
      track: i < 2 ? sole[0] : sole[0] > 100 ? 119 : 46, phase: 'turn' };
    const points = body.map(([sx, sy], z) => ({ ...sockets[z], x: sx, y: sy }));
    clips.set(name, { row: turnRow, name, loop: false, frames: [frame], total: frame.d });
    frames.push({ ...frame, key: turnRow + ':' + i, sheet: 'turn' });
    byName.set(name, points);
    return points;
  });
  motionSockets.set(turnRow, turnPoints);
  const stepRow = 'technique-transfer';
  const stepPoints = passing.map(({ at: [x, y], sockets: body, edges }, i) => {
    const name = 'hero-plant-' + i;
    const frame = { i, x, y, d: stride };
    const points = body.map(([sx, sy], z) => ({ ...sockets[z], x: sx, y: sy }));
    clips.set(name, { row: stepRow, name, loop: false, frames: [frame], total: frame.d });
    frames.push({ ...frame, key: stepRow + ':' + i, sheet: 'step' });
    byName.set(name, points);
    posesByName[name] = { sole: landmarks.steps[i], edges,
      track: i === passing.length - 1 ? 42 : 46, phase: 'transfer' };
    return points;
  });
  motionSockets.set(stepRow, stepPoints);
  for (const { pack, pose, sheet } of packs) {
    for (const [kind, { frames: poses, active }] of Object.entries(pack.moves)) {
      const row = `technique-${sheet}-${kind}`;
      let time = 0;
      const beats = [];
      poses.forEach(({ at: [x, y], contact, seconds }, i) => {
        const name = pose(kind, i);
        const frame = { i, x, y, d: seconds ?? 0.1 };
        clips.set(name, { row, name, loop: false, frames: [frame], total: frame.d });
        frames.push({ ...frame, key: `${row}:${i}`, sheet });
        const cel = art.id === 'liv' ? livTechnique(sheet, x, y) : null;
        const body = cel?.sockets ?? (art.id === 'hero' ? swordBody : bodies[art.id])[sheet][(4 * y + x) / 160];
        if (body) {
          const points = body.map(([sx, sy], z) => ({ ...sockets[z], x: sx, y: sy }));
          if (!motionSockets.has(row)) motionSockets.set(row, []);
          motionSockets.get(row)[i] = points;
          byName.set(name, points);
        }
        if (sheet === 'mastery' && kind.includes('-')) {
          const anchors = landmarks.mastery[(4 * y + x) / 160];
          // An explicit override changes the support foot (raised knee on Sera's rush).
          const track = anchors.track ?? { hero: 48, karna: 42, sera: 110, ines: 41, liv: 34 }[art.id];
          posesByName[name] = { ...anchors, track, kind,
            phase: i < active ? 'load' : i === active ? 'strike' : 'recover' };
          // The raised shield was drawn at a smaller scale than its neighbours.
          // Normalize at the sole before locating either the rim or body marks.
          if (kind === 'shieldHold-tempo' && i === active) posesByName[name].paintScale = 1.21;
        }
        if (cel?.contact || contact) contacts[name] = cel?.contact ?? contact;
        beats.push([i, time]);
        time += frame.d;
      });
      if (sheet === 'mastery') {
        // The axe and the drawn-back point load on the left. Crossing to the
        // far boot first would reverse the swing. The shield stops at centre.
        const entry = registerEntry(art.id, kind, forms, entries[kind]?.holds);
        const steps = entry ? 3 : /^(emberHew|ironPoint)-/.test(kind) ? 1 : art.id === 'sera' ? 2 : passing.length;
        const turn = entries[kind]?.holds.map(ms => ms / 1000) ?? turnSeconds[art.id].slice();
        turn[1] += stride;
        turn[3] += stride * (steps - 1);
        masteryMotion[kind] = { turn, stride, steps, entry, poseKind: kind,
          contactPose: pose(kind, active), beats, strike: beats[active][1], duration: time };
      }
    }
  }
  return {
    ...art, turnUrl, stepUrl, formUrl: forms.url, posesByName, turnEdges: turns[art.id].map(({ edges }) => edges),
    doctrineUrl: texture(art.id), masteryUrl: masteryTexture(art.id),
    doctrineContacts: contacts, masteryMotion,
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row.startsWith('technique-') ? motionSockets.get(row)?.[i] ?? sockets : art.socketsAt(row, i),
    socketsStart: (name) => clips.has(name) ? byName.get(name) ?? sockets : art.socketsStart(name),
    socketsFor: (name) => clips.has(name) ? byName.get(name) ?? sockets : art.socketsFor(name),
  };
}
