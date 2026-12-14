// Each row is drawn for one capstone. All landmarks are in that drawing's
// local pixel space, including the edge behind an occluding forearm.
const roots = import.meta.glob('../../../assets/melee/turns/forms/*.json', { eager: true, import: 'default' });
const sheets = import.meta.glob('../../../assets/melee/turns/forms/*.png', { eager: true, import: 'default', query: '?url' });

// Milliseconds spent crossing, catching weight and releasing the supporting foot.
const transfer = {
  'scarfBreak-breach': [42, 47, 54], 'scarfBreak-tempo': [52, 63, 42],
  'ironPoint-rip': [40, 49, 42], 'ironPoint-crush': [62, 56, 75],
  'hookReap-crush': [61, 55, 67], 'hookReap-rip': [55, 70, 42],
  'hookBind-guard': [67, 57, 85], 'hookBind-retreat': [60, 43, 53],
  'emberHew-crush': [68, 52, 93], 'emberHew-rip': [69, 57, 49],
  'haftBrace-guard': [59, 65, 76], 'haftBrace-tempo': [56, 67, 42],
  'shieldHold-guard': [78, 63, 91], 'shieldHold-tempo': [65, 43, 69],
  'shieldRush-breach': [43, 56, 44], 'shieldRush-tempo': [61, 68, 48],
  'crossRiposte-rip': [43, 52, 41], 'crossRiposte-retreat': [54, 43, 49],
  'shadowStep-breach': [41, 49, 42], 'shadowStep-guard': [44, 51, 76],
};
const order = [['turn', 0], ['turn', 1], ['plant', 0], ['turn', 2], ['turn', 3], ['plant', 1], ['plant', 2]];

export function registerEntry(id, kind, art, holds) {
  if (!holds) return null;
  const base = '../../../assets/melee/turns/forms/' + id;
  const drawings = roots[base + '.json'][kind];
  art.url = sheets[base + '.png'];
  const row = 'technique-entry-' + kind;
  const body = [];
  art.motionSockets.set(row, body);
  return order.map(([part, index], i) => {
    const { at: [x, y], sockets, ...mark } = drawings[i];
    const pose = 'hero-' + part + '-' + kind + '-' + index;
    const turn = part === 'turn';
    const seconds = (turn ? holds : transfer[kind])[index] / 1000;
    const frame = { i, x, y, d: seconds };
    body[i] = sockets.map(([sx, sy], z) => ({ ...art.sockets[z], x: sx, y: sy }));
    art.frames.push({ ...frame, key: row + ':' + i, sheet: 'form' });
    art.clips.set(pose, { row, name: pose, loop: false, frames: [frame], total: seconds });
    art.byName.set(pose, body[i]);
    art.posesByName[pose] = { ...mark, kind, phase: turn ? 'turn' : 'transfer' };
    return { pose, seconds, arc: turn ? index : 0 };
  });
}
