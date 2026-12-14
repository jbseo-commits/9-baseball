import travel from '../../../assets/melee/travel/body.json';

const sheets = import.meta.glob('../../../assets/melee/travel/*.png', { eager: true, import: 'default', query: '?url' });

// Milliseconds for the push off, stride and touchdown within the 380 ms advance.
// The 300 ms mastery advance already includes 70 ms of preparation.
const gait = {
  hero: [78, 179, 123],
  liv: [91, 167, 122],
  karna: [112, 154, 114],
  sera: [104, 149, 127],
  ines: [63, 190, 127],
};

export function withTravel(art) {
  const { id } = art;
  const row = 'travel';
  const base = art.socketsStart('hero-ready');
  const body = travel[id].map(({ points }) =>
    points.map(([x, y], i) => ({ ...base[i], x, y })));
  const frames = travel[id].map((_, i) => ({
    key: row + ':' + i, x: (i % 3) * 160, y: Math.floor(i / 3) * 160, sheet: row,
  }));

  // Reuse the exact idle texture on landing, with its own registration.
  const ready = art.clip('hero-ready');
  const key = ready.row + ':' + ready.frames[0].i;
  frames.push({ ...art.frames.find(f => f.key === key), key: row + ':6' });
  body.push(base);

  const clips = new Map();
  function register(name, indices, ms, next = null) {
    const sequence = indices.map((i, j) => ({ i, x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 }));
    clips.set(name, { name, row, frames: sequence, total: ms.reduce((s, n) => s + n, 0) / 1000, next, loop: false });
  }
  register('hero-dash', [0, 1, 2], gait[id]);
  register('hero-land', [2, 6], [74, 106], 'hero-ready');
  register('hero-victory', [2, 3, 4], [85, 158, 415]);
  register('hero-down', [0, 5], [135, 480]);

  return {
    ...art, travelUrl: sheets['../../../assets/melee/travel/' + id + '.png'],
    frames: [...art.frames, ...frames],
    clip: (name) => clips.get(name) ?? art.clip(name),
    known: (name) => clips.has(name) || art.known(name),
    socketsAt: (r, i) => r === row ? body[i] : art.socketsAt(r, i),
    socketsStart: (name) => clips.has(name) ? body[clips.get(name).frames[0].i] : art.socketsStart(name),
    socketsFor: (name) => clips.has(name) ? body[clips.get(name).frames.at(-1).i] : art.socketsFor(name),
  };
}
