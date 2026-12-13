import bodies from '../../../assets/melee/turns/body.json';
import turns from '../../../assets/melee/turns/pivot.json';
import turnUrl from '../../../assets/melee/turns/pivot.png';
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
const masteryPacks = Object.fromEntries(Object.entries(masteries).map(([id, pack]) => {
  const extra = variants.fighters[id];
  if (!extra) return [id, pack];
  // The old lead-in began from idle. After a pivot stay low, drawing the hook
  // back or taking the weight on the shield before the original wind-up.
  const entries = {
    'hookReap-crush': 12, 'hookReap-rip': 14, 'hookBind-guard': 10, 'hookBind-retreat': 12,
    'shieldHold-guard': 14, 'shieldHold-tempo': 11, 'shieldRush-breach': 14, 'shieldRush-tempo': 14,
  };
  const moves = { ...pack.moves, ...extra.moves };
  for (const [kind, index] of Object.entries(entries)) {
    if (!moves[kind]) continue;
    const [first, ...rest] = moves[kind].frames;
    const at = [(index % 4) * 160, Math.floor(index / 4) * 160];
    moves[kind] = { ...moves[kind], frames: [{ ...first, at }, ...rest] };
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
  const turn = turnSeconds[art.id];
  const turnRow = 'technique-turn';
  const turnPoints = turns[art.id].map(({ at: [x, y], sockets: body }, i) => {
    const name = 'hero-turn-' + i;
    const frame = { i, x, y, d: turn[i] };
    const points = body.map(([sx, sy], z) => ({ ...sockets[z], x: sx, y: sy }));
    clips.set(name, { row: turnRow, name, loop: false, frames: [frame], total: frame.d });
    frames.push({ ...frame, key: turnRow + ':' + i, sheet: 'turn' });
    byName.set(name, points);
    return points;
  });
  motionSockets.set(turnRow, turnPoints);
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
        if (cel?.contact || contact) contacts[name] = cel?.contact ?? contact;
        beats.push([i, time]);
        time += frame.d;
      });
      if (sheet === 'mastery') masteryMotion[kind] = { turn, poseKind: kind, contactPose: pose(kind, active), beats, strike: beats[active][1], duration: time };
    }
  }
  return {
    ...art, turnUrl, turnEdges: turns[art.id].map(({ edges }) => edges),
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
