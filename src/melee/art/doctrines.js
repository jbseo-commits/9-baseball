import { doctrinePose, masteryPose } from '../stage/technique-motion.js';
import manifest from '../../../assets/melee/doctrines/manifest.json';
import masteries from '../../../assets/melee/masteries/manifest.json';
import variants from '../../../assets/melee/actions-v2/masteries/manifest.json';
import inesExchange from '../../../assets/melee/ines-exchange/ines.json';
import inesAtlas from '../../../assets/melee/ines-exchange/ines.webp';

const atlases = import.meta.glob('../../../assets/melee/doctrines/*.webp', { eager: true, import: 'default', query: '?url' });
const texture = (id) => atlases[`../../../assets/melee/doctrines/${id}.webp`];

const masteryAtlases = import.meta.glob('../../../assets/melee/masteries/*.webp', { eager: true, import: 'default', query: '?url' });
// Authored mastery variants (actions-v2/<fighter>-<move>) are packed per fighter by actions-v2/masteries/build.py.
// The packed atlas keeps the base mastery cels in rows 0-1, so a fighter with variants reads every mastery cel from it.
const variantAtlases = import.meta.glob('../../../assets/melee/actions-v2/masteries/*.webp', { eager: true, import: 'default', query: '?url' });
const masteryTexture = (id) => variantAtlases[`../../../assets/melee/actions-v2/masteries/${id}.webp`]
  ?? masteryAtlases[`../../../assets/melee/masteries/${id}.webp`];
const masteryPacks = Object.fromEntries(Object.entries(masteries).map(([id, pack]) => {
  const extra = variants.fighters[id];
  return [id, extra ? { ...pack, rows: extra.rows, moves: { ...pack.moves, ...extra.moves } } : pack];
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

export function withDoctrineArt(art) {
  const packs = [
    { pack: manifest[art.id], pose: doctrinePose, sheet: 'doctrine' },
    { pack: masteryPack(art.id), pose: masteryPose, sheet: 'mastery' },
  ];
  const clips = new Map();
  const contacts = {};
  const frames = [];
  const sockets = art.socketsStart('hero-ready');
  const masteryMotion = {};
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
        if (contact) contacts[name] = contact;
        beats.push([i, time]);
        time += frame.d;
      });
      if (sheet === 'mastery') masteryMotion[kind] = { poseKind: kind, beats, strike: beats[active][1], duration: time };
    }
  }
  return {
    ...art, doctrineUrl: texture(art.id), masteryUrl: masteryTexture(art.id),
    doctrineContacts: contacts, masteryMotion,
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row.startsWith('technique-') ? sockets : art.socketsAt(row, i),
    socketsStart: (name) => clips.has(name) ? sockets : art.socketsStart(name),
    socketsFor: (name) => clips.has(name) ? sockets : art.socketsFor(name),
  };
}
