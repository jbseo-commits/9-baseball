import { wardPose } from './wards.js';

const marks = import.meta.glob('../../../assets/melee/turns/responses/*.json', { eager: true, import: 'default' });
const sheets = import.meta.glob('../../../assets/melee/turns/responses/*.png', { eager: true, query: '?url', import: 'default' });

// Keep the original impact tiles. Each adjacent drawing has its own landmarks,
// so even a heel-level parry still uses the actual arm and leg positions.
export function registerResponses(id, data, clips, sockets, blades) {
  const base = '../../../assets/melee/turns/responses/' + id;
  const cells = marks[base + '.json'];
  // Sera changes from deflecting with the front of the shield to striking
  // with the drawn sword. Keep the same steel endpoint through the swing.
  const responseCells = id === 'sera' ? cells.map((c, i) => i === 21 || i === 23
    ? { ...c, edges: [c.edges[1], c.edges[0]] } : c) : cells;
  const row = 'response';
  const contactMarks = {};
  const bladeTips = {};
  data.rows[row] = {
    frames: cells.map(c => c.at),
    ms: [...Array(18).fill(90), 155, 176, 192, 146, 64, 90],
    loop: false,
  };
  data.sockets[row] = cells.map(c => sockets(c.sockets));
  const place = (name, i) => {
    clips[name] = { row, frames: [i] };
    contactMarks[name] = cells[i].edges[0];
    bladeTips[name] = cells[i].edges;
    return name;
  };
  const liveDefense = blades.map(({ contact }, zone) => {
    const pose = wardPose(zone);
    contactMarks[pose] = contact;
    return {
      prepare: place('hero-brace-' + zone, zone),
      contact: pose,
      recover: place('hero-release-' + zone, zone + 9),
      regional: true,
    };
  });
  for (const [i, height] of ['high', 'mid', 'low'].entries()) {
    clips['hero-hit-' + height] = { row, frames: [18 + i], next: 'hero-ready' };
  }
  // The second tile crosses the opponent at the 150 ms heavy counter cue.
  clips['hero-heavy-counter'] = { row, frames: [21, 22, 23] };
  return { liveDefense, contactMarks, bladeTips, responseUrl: sheets[base + '.png'], responseCells };
}
