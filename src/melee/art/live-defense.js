import atlas from '../../../assets/melee/final-nine/hero-live-nine.webp';
import manifest from '../../../assets/melee/final-nine/hero-live-nine.json';

const row = 'live-defense';
const pose = (i) => `hero-live-nine-${i}`;
const radii = [[9, 11], [8, 10], [9, 11], [10, 11], [10, 13], [10, 12], [11, 15], [10, 11], [11, 15]];

/** Register transparent actors cut from the approved drawings on the same stage as the enemy and cards. */
export function withLiveDefenseArt(art) {
  const clips = new Map();
  const frames = [];
  const sockets = [];
  const contactMarks = { ...art.contactMarks };
  for (const cel of manifest.frames) {
    if (!cel?.sockets?.length || cel.usable === false) continue;
    const i = cel.index;
    const frame = { i, x: (i % manifest.columns) * 160, y: Math.floor(i / manifest.columns) * 160, d: .11 };
    frames.push({ ...frame, key: `${row}:${i}`, sheet: 'liveDefense' });
    clips.set(pose(i), { row, name: pose(i), loop: false, frames: [frame], total: frame.d });
    sockets[i] = cel.sockets.map(([x, y], zone) => ({ x, y, rx: radii[zone][0], ry: radii[zone][1] }));
    if (cel.contact) contactMarks[pose(i)] = cel.contact;
  }
  // The grounded stance is the same actor before the card is played and after it recovers.
  for (const name of ['hero-idle-a', 'hero-idle-b', 'hero-ready']) clips.set(name, clips.get(pose(manifest.idle)));
  for (const [i, level] of ['high', 'mid', 'low'].entries()) {
    clips.set(`hero-hit-${level}`, clips.get(pose(manifest.hurt[i])));
  }
  const poseSockets = (name) => sockets[clips.get(name)?.frames[0].i];
  return {
    ...art, liveDefenseUrl: atlas, contactMarks,
    liveDefense: manifest.zones.map(({ prepare, contact, recover }) => ({
      prepare: pose(prepare), contact: pose(contact), recover: pose(recover),
    })),
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (which, i) => which === row ? sockets[i] : art.socketsAt(which, i),
    socketsStart: (name) => poseSockets(name) ?? art.socketsStart(name),
    socketsFor: (name) => poseSockets(name) ?? art.socketsFor(name),
  };
}
