import { doctrinePose } from '../stage/technique-motion.js';
import manifest from '../../../assets/melee/doctrines/manifest.json';
import inesExchange from '../../../assets/melee/ines-exchange/ines.json';
import inesAtlas from '../../../assets/melee/ines-exchange/ines.webp';

const atlases = import.meta.glob('../../../assets/melee/doctrines/*.webp', { eager: true, import: 'default', query: '?url' });
const texture = (id) => atlases[`../../../assets/melee/doctrines/${id}.webp`];

export function doctrineCel(fighter, kind, index) {
  const pack = manifest[fighter];
  const record = pack?.moves[kind];
  if (record) {
    const [x, y] = record.frames[index ?? record.active].at;
    return { url: texture(fighter), x, y, columns: 4, rows: Object.keys(pack.moves).length };
  }
  if (fighter === 'ines' && kind === 'crossRiposte') {
    const cell = inesExchange.clips['riposte-cross'][index ?? 4];
    const [x, y] = inesExchange.row.frames[cell];
    return { url: inesAtlas, x, y, columns: 7, rows: 12 };
  }
  return null;
}

export function withDoctrineArt(art) {
  const pack = manifest[art.id];
  const fresh = Object.entries(pack.moves);
  const clips = new Map();
  const contacts = {};
  const frames = [];
  const sockets = art.socketsStart('hero-ready');
  for (const [kind, { frames: poses }] of fresh) {
    const row = `technique-${kind}`;
    poses.forEach(({ at: [x, y], contact }, i) => {
      const name = doctrinePose(kind, i);
      const frame = { i, x, y, d: 0.1 };
      clips.set(name, { row, name, loop: false, frames: [frame], total: frame.d });
      frames.push({ ...frame, key: `${row}:${i}`, sheet: 'doctrine' });
      if (contact) contacts[name] = contact;
    });
  }
  return {
    ...art, doctrineUrl: texture(art.id), doctrineContacts: contacts,
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row.startsWith('technique-') ? sockets : art.socketsAt(row, i),
    socketsStart: (name) => clips.has(name) ? sockets : art.socketsStart(name),
    socketsFor: (name) => clips.has(name) ? sockets : art.socketsFor(name),
  };
}
