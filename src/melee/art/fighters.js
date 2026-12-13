import { HERO, makeHeroArt } from './assets.js';
import { withLiveDefenseArt } from './live-defense.js';
import { withDoctrineArt } from './doctrines.js';
import { wardPose } from './wards.js';
import inesExchange from '../../../assets/melee/ines-exchange/ines.json';
import inesAtlas from '../../../assets/melee/ines-exchange/ines.webp';

const bases = import.meta.glob('../../../assets/melee/fighters-v1/*.json', { eager: true, import: 'default' });
const manifests = import.meta.glob('../../../assets/melee/fighters-wards-v1/*.json', { eager: true, import: 'default' });
const textures = import.meta.glob([
  '../../../assets/melee/fighters-wards-v1/*.webp',
  '!../../../assets/melee/fighters-wards-v1/ines.webp',
], { eager: true, import: 'default', query: '?url' });

// In-cell body centres, sampled on the drawn idle and hit cels. Order is the gameplay grid.
const BODY = {
  karna: [
    [[65, 66], [80, 60], [93, 71], [62, 87], [78, 88], [94, 86], [53, 122], [73, 112], [98, 122]],
    [[56, 65], [69, 58], [83, 70], [63, 84], [78, 88], [98, 88], [56, 120], [78, 110], [107, 120]],
  ],
  sera: [
    [[58, 66], [74, 58], [87, 71], [54, 87], [73, 87], [95, 89], [52, 122], [74, 112], [98, 124]],
    [[53, 66], [68, 57], [82, 68], [58, 87], [76, 87], [96, 88], [62, 122], [80, 113], [100, 123]],
  ],
  ines: [
    [[55, 68], [74, 59], [90, 70], [55, 87], [70, 88], [91, 89], [46, 120], [68, 111], [98, 122]],
    [[47, 68], [57, 59], [73, 69], [53, 88], [71, 89], [91, 89], [54, 122], [73, 113], [95, 122]],
  ],
  liv: [
    [[45, 67], [63, 57], [78, 70], [48, 87], [64, 86], [84, 87], [44, 121], [68, 111], [91, 123]],
    [[49, 65], [61, 57], [77, 70], [50, 85], [68, 88], [87, 87], [55, 121], [74, 111], [101, 122]],
  ],
};

// Centres of Sera's shield in the nine ward cels, in their native 160px cell.
const exchangePose = (index) => `hero-exchange-${index}`;
const INES_MOVES = Object.fromEntries(Object.entries(inesExchange.clips)
  .map(([move, indices]) => [move, indices.map(exchangePose)]));

const SERA_SHIELD_FACES = [[45, 62], [99, 51], [119, 51], [87, 86], [101, 80], [114, 79], [28, 110], [85, 101], [107, 109]];

const SOCKET_RADII = [[9, 11], [8, 10], [9, 11], [10, 11], [10, 13], [10, 12], [11, 15], [10, 11], [11, 15]];
const sockets = (points) => points.map((point, zone) => [...point, ...SOCKET_RADII[zone]]);

function fighter(id) {
  const base = bases[`../../../assets/melee/fighters-v1/${id}.json`];
  const name = `../../../assets/melee/fighters-wards-v1/${id}`;
  const wards = manifests[`${name}.json`];
  const [idle, hurt] = BODY[id];
  const cels = Object.fromEntries(Object.values(base.cels).map((cel) => [cel.atlas.join(','), cel]));
  const bbox = Object.fromEntries(Object.entries(base.rows).map(([row, clip]) => [row, clip.frames.map((point) => cels[point.join(',')].bbox)]));
  const timings = base.rows.attack.ms;
  const allSockets = Object.fromEntries(Object.entries(base.rows)
    .map(([row, clip]) => [row, clip.frames.map((_, i) => sockets(row === 'hurt_mid' && i === 0 ? hurt : idle))]));
  const wardSockets = wards.heads.map(([x, y]) => {
    const [headX, headY] = idle[1];
    return sockets(idle.map(([px, py], zone) => {
      const weight = [1, 0.55, 0.12][Math.floor(zone / 3)];
      return [Math.round(px + (x - headX) * weight), Math.round(py + (y - headY) * weight)];
    }));
  });
  const data = {
    ...base,
    rows: { ...base.rows, wards: wards.row },
    bbox: { ...bbox, wards: wards.bbox },
    sockets: { ...allSockets, wards: wardSockets },
    wardPalette: wards.wardPalette,
    ...(id === 'sera' ? { shieldFaces: SERA_SHIELD_FACES } : {}),
  };
  const attack = (frames, speed = 1) => ({ row: 'attack', frames, speed });
  const clips = {
    'hero-idle-a': { row: 'idle' },
    'hero-idle-b': { row: 'idle' },
    'hero-ready': { row: 'idle' },
    'hero-guard-high': { row: 'wards', frames: [1] },
    'hero-guard-mid': { row: 'wards', frames: [4] },
    'hero-guard-low': { row: 'wards', frames: [7] },
    ...Object.fromEntries(wards.row.frames.map((_, zone) => [wardPose(zone), { row: 'wards', frames: [zone] }])),
    ...Object.fromEntries(['high', 'mid', 'low'].map((row) => [`hero-hit-${row}`, { row: 'hurt_mid', speed: 1.4, next: 'hero-ready' }])),
    'hero-counter': attack([1, 2, 3, 4], timings[1] / 90),
    'hero-heavy-counter': attack([1, 2, 3, 4], timings[1] / 150),
    'hero-dash': { row: 'advance', frames: [0, 1], speed: (base.rows.advance.ms[0] + base.rows.advance.ms[1]) / 380 },
    'hero-land': { row: 'advance', frames: [2], next: 'hero-ready' },
    'hero-step-back': { row: 'advance', frames: [1, 0], speed: 1.5 },
    'hero-finisher-ready': attack([1]),
    'hero-finisher-cut': attack([2, 3]),
    'hero-finisher-after': attack([3, 4]),
    'hero-victory': { row: 'victory' },
    'hero-down': { row: 'defeat' },
  };
  if (id === 'sera') {
    clips['hero-shield-drive'] = { row: 'advance', frames: [1] };
  }
  if (id === 'ines') {
    data.rows.exchange = inesExchange.row;
    data.bbox.exchange = inesExchange.bbox;
    data.sockets.exchange = inesExchange.sockets;
    for (const index of inesExchange.row.frames.keys()) {
      clips[exchangePose(index)] = { row: 'exchange', frames: [index] };
    }
    clips['hero-cross-load'] = attack([1]);
    clips['hero-cross-edge'] = attack([2]);
    clips['hero-cross-open'] = attack([3]);
    clips['hero-veil-slide'] = { row: 'advance', frames: [1] };
  }
  const art = makeHeroArt(id, id === 'ines' ? inesAtlas : textures[`${name}.webp`], data, clips, wards.blades);
  return id === 'ines' ? {
    ...art, exchangeMoves: INES_MOVES,
    contactMarks: Object.fromEntries(Object.entries(inesExchange.contacts).map(([i, point]) => [exchangePose(i), point])),
    bladeTips: Object.fromEntries(inesExchange.blades.map((blades, i) => [exchangePose(i), blades.map(({ tip }) => tip)])),
  } : art;
}

export const FIGHTER_ART = {
  hero: withLiveDefenseArt(withDoctrineArt(HERO)),
  ...Object.fromEntries(['karna', 'sera', 'ines', 'liv'].map((id) => [id, withDoctrineArt(fighter(id))])),
};
