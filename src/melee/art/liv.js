import { makeHeroArt } from './assets.js';
import { wardPose } from './wards.js';
import atlas from '../../../assets/melee/liv-motion/liv-combat.png';
import motion from '../../../assets/melee/liv-motion/liv.json';

const { cells, wards } = motion;
const position = (i) => [(i % 4) * 160, Math.floor(i / 4) * 160];
const pose = (i) => 'hero-liv-' + cells[i].name;

// Combat and card previews use the same physical cels, even when several skills
// share a wind-up. Map the legacy 4-column technique slot to its drawing.
export function livTechnique(sheet, x, y) {
  return cells[motion[sheet][(y * 4 + x) / 160]];
}

export function livFighter(base, wardData, sockets) {
  const data = {
    actor: 'liv', cell: base.cell, pivot: base.pivot, wardPalette: wardData.wardPalette,
    rows: {}, bbox: {}, sockets: {},
  };
  function row(name, indices, ms, loop = false) {
    data.rows[name] = { frames: indices.map(position), loop, ms };
    data.bbox[name] = indices.map((i) => cells[i].bbox);
    data.sockets[name] = indices.map((i) => sockets(cells[i].sockets));
  }
  row('motion', cells.map((_, i) => i), cells.map(() => 100));
  row('wards', wards.map(([, i]) => i), wardData.row.ms);
  row('idle', [0], base.rows.idle.ms, true);
  row('attack', [0, 20, 21, 22, 0], base.rows.attack.ms);
  row('advance', [20, 44, 0], base.rows.advance.ms);
  const attack = (frames, speed = 1) => ({ row: 'attack', frames, speed });
  const hold = (i) => ({ row: 'motion', frames: [i] });
  const clips = {
    'hero-idle-a': { row: 'idle' },
    'hero-idle-b': { row: 'idle' },
    'hero-ready': { row: 'idle' },
    'hero-counter': attack([1, 2, 3, 4], base.rows.attack.ms[1] / 90),
    'hero-heavy-counter': attack([1, 2, 3, 4], base.rows.attack.ms[1] / 150),
    'hero-dash': { row: 'advance', frames: [0, 1], speed: (base.rows.advance.ms[0] + base.rows.advance.ms[1]) / 380 },
    'hero-land': { row: 'advance', frames: [2], next: 'hero-ready' },
    'hero-step-back': { row: 'advance', frames: [1, 2], speed: 1.5 },
    'hero-finisher-ready': attack([1]),
    'hero-finisher-cut': attack([2, 3]),
    'hero-finisher-after': attack([3, 4]),
    'hero-victory': hold(45),
    'hero-down': hold(46),
  };
  for (const [i, level] of ['high', 'mid', 'low'].entries()) {
    clips['hero-guard-' + level] = hold([2, 3, 4][i]);
    clips['hero-hit-' + level] = { row: 'motion', frames: [17 + i, 23], next: 'hero-ready' };
  }
  const contactMarks = {};
  const blades = wards.map(([, i], zone) => {
    const { grips, tip, contact } = cells[i];
    const rear = zone % 3 === 0;
    clips[wardPose(zone)] = { row: 'wards', frames: [zone] };
    contactMarks[wardPose(zone)] = contact;
    return { grip: grips[rear ? 0 : 1], tip, contact, rear };
  });
  const liveDefense = wards.map(([before, , after], zone) => {
    for (const i of [before, after]) {
      clips[pose(i)] = hold(i);
      contactMarks[pose(i)] = cells[i].contact;
    }
    return { prepare: pose(before), contact: wardPose(zone), recover: pose(after) };
  });
  return { ...makeHeroArt('liv', atlas, data, clips, blades), liveDefense, contactMarks };
}
