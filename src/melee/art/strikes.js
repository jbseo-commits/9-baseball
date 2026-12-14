import strikes from '../../../assets/melee/strikes/body.json';

const sheets = import.meta.glob('../../../assets/melee/strikes/*.png', { eager: true, import: 'default', query: '?url' });

export function withStrikes(art) {
  const { id } = art;
  const cells = strikes[id];
  const row = 'strike';
  const idle = art.socketsStart('hero-ready');
  const body = cells.map(cell => cell.sockets.map(([x, y], zone) => ({ ...idle[zone], x, y })));
  const frames = cells.map((_, i) => ({ key: row + ':' + i, x: i % 3 * 160, y: Math.floor(i / 3) * 160, sheet: row }));
  const clips = new Map();
  function register(name, indices, ms) {
    const sequence = indices.map((i, j) => ({ i, x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 }));
    clips.set(name, { name, row, frames: sequence, total: ms.reduce((s, n) => s + n, 0) / 1000, next: null, loop: false });
  }

  // Separate from both the regular riposte and the nine-contact perfect defense.
  // Hold the contact cel during hitstop. The actor clock restarts on release.
  if (id === 'liv') register('hero-heavy-counter', [0, 1, 2], [144, 76, 118]);
  const load = id === 'ines' ? 2 : 3;
  register('hero-finisher-ready', [load], [420]);
  register('hero-finisher-cut', [load + 1], [350]);
  register('hero-finisher-after', [load + 2], [550]);

  // The knife fighter already has a drawn crouch in the low guard row.
  const transfers = id === 'liv' ? [6, 7, 8] : id === 'ines' ? [null, 0, 1] : [0, 1, 2];
  const handoff = transfers.map((index, j) => {
    if (index == null) return 'hero-guard-low';
    const name = 'hero-transfer-' + ['low', 'pivot', 'high'][j];
    register(name, [index], [110]);
    return name;
  });

  return {
    ...art,
    strikeUrl: sheets['../../../assets/melee/strikes/' + id + '.png'],
    strikes: cells,
    liveDefense: art.liveDefense.map(move => ({ ...move, independentHeavy: true, handoff })),
    frames: [...art.frames, ...frames],
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (r, i) => r === row ? body[i] : art.socketsAt(r, i),
    socketsStart: name => clips.has(name) ? body[clips.get(name).frames[0].i] : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body[clips.get(name).frames.at(-1).i] : art.socketsFor(name),
  };
}
