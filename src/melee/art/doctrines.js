import { doctrinePose, masteryPose } from '../stage/technique-motion.js';
import manifest from '../../../assets/melee/doctrines/manifest.json';
import masteries from '../../../assets/melee/masteries/manifest.json';
import variants from '../../../assets/melee/actions-v2/masteries/manifest.json';
import inesExchange from '../../../assets/melee/ines-exchange/ines.json';
import inesAtlas from '../../../assets/melee/ines-exchange/ines.webp';

const atlases = import.meta.glob('../../../assets/melee/doctrines/*.webp', { eager: true, import: 'default', query: '?url' });
const texture = (id) => atlases[`../../../assets/melee/doctrines/${id}.webp`];

// Mastery cels ship from actions-v2/masteries: build.py packs each fighter's base mastery cels (rows 0-1) with its
// authored variants (actions-v2/<fighter>-<move>), so the base masteries/*.webp sheets are sources, not runtime art.
const masteryAtlases = import.meta.glob('../../../assets/melee/actions-v2/masteries/*.webp', { eager: true, import: 'default', query: '?url' });
const masteryTexture = (id) => masteryAtlases[`../../../assets/melee/actions-v2/masteries/${id}.webp`];
const masteryPacks = Object.fromEntries(Object.entries(masteries).map(([id, pack]) => {
  const extra = variants.fighters[id];
  return [id, extra ? { ...pack, rows: extra.rows, moves: { ...pack.moves, ...extra.moves } } : pack];
}));
const masteryPack = (id) => masteryPacks[id];

// Dense 8-frame strips (1280x160, eight 160 px cells) for two masteries. They replace only that base mastery's
// playback on the stage; the 4-frame cels stay for the card art and every variant keeps its own frames.
const stripUrls = import.meta.glob('../../../assets/melee/actions-v2/masteries/*-8f.webp', { eager: true, import: 'default', query: '?url' });
const strip = (file, kind, active, seconds, contact) => ({
  url: stripUrls[`../../../assets/melee/actions-v2/masteries/${file}`], kind,
  move: { active, frames: seconds.map((s, i) => ({ at: [i * 160, 0], seconds: s, ...(i === active ? { contact } : {}) })) },
});
export const STRIPS_8F = {
  hero: strip('hero-pierce-8f.webp', 'ironPoint', 4, [0.05, 0.05, 0.06, 0.06, 0.1, 0.08, 0.07, 0.08], [150, 66]),
  sera: strip('sera-justguard-8f.webp', 'shieldHold', 4, [0.06, 0.06, 0.06, 0.06, 0.14, 0.08, 0.09, 0.1], [110, 70]),
};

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
  const dense = STRIPS_8F[art.id];
  const packs = [
    { pack: manifest[art.id], pose: doctrinePose, sheet: 'doctrine' },
    { pack: masteryPack(art.id), pose: masteryPose, sheet: 'mastery' },
    // last, so its poses and motion replace the base mastery's 4 frames for that one move
    ...(dense ? [{ pack: { moves: { [dense.kind]: dense.move } }, pose: masteryPose, sheet: 'strip8' }] : []),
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
      // a dense strip retimes the move: the base cels' contact frame is no longer the contact
      if (sheet === 'strip8') for (const name of Object.keys(contacts)) if (/^\d+$/.test(name.slice(pose(kind, '').length)) && name.startsWith(pose(kind, ''))) delete contacts[name];
      poses.forEach(({ at: [x, y], contact, seconds }, i) => {
        const name = pose(kind, i);
        const frame = { i, x, y, d: seconds ?? 0.1 };
        clips.set(name, { row, name, loop: false, frames: [frame], total: frame.d });
        frames.push({ ...frame, key: `${row}:${i}`, sheet });
        if (contact) contacts[name] = contact;
        beats.push([i, time]);
        time += frame.d;
      });
      if (sheet !== 'doctrine') masteryMotion[kind] = { poseKind: kind, contactPose: pose(kind, active), beats, strike: beats[active][1], duration: time };
    }
  }
  return {
    ...art, doctrineUrl: texture(art.id), masteryUrl: masteryTexture(art.id), strip8Url: dense?.url,
    doctrineContacts: contacts, masteryMotion,
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row.startsWith('technique-') ? sockets : art.socketsAt(row, i),
    socketsStart: (name) => clips.has(name) ? sockets : art.socketsStart(name),
    socketsFor: (name) => clips.has(name) ? sockets : art.socketsFor(name),
  };
}
