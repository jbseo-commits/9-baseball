import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

it.each(Object.keys(FIGHTER_ART))('%s has separate replies and a registered execution', id => {
  const art = FIGHTER_ART[id];
  const png = readFileSync('assets/melee/strikes/' + id + '.png');
  const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  const clips = ['counter', 'heavy-counter', 'finisher-ready', 'finisher-cut', 'finisher-after']
    .map(key => art.clip('hero-' + key));
  const impact = clips.map((clip, i) => {
    const f = art.frameAt(clip, [.09, .15, 0, 0, 0][i]);
    const { sheet, x, y } = art.frames.find(cell => cell.key === clip.row + ':' + f.i);
    return [sheet, x, y].join('/');
  });
  expect(new Set(impact).size).toBe(5);
  for (const [i, { sockets, edges, sole }] of art.strikes.entries()) {
    expect(new Set(sockets.map(p => p.join())).size).toBe(9);
    expect(art.socketsAt('strike', i).map(s => [s.x, s.y])).toEqual(sockets);
    expect(edges.length).toBe(id === 'ines' ? 2 : 1);
    for (const [x, y] of [...edges, ...sockets, sole]) {
      const offset = (Math.floor(i / 3) * 160 + y) * (480 * 4 + 1) + 4 * (i % 3 * 160 + x) + 4;
      expect(raw[offset]).toBe(255);
    }
    expect(sole[1]).toBe(id === 'ines' && i === 3 ? 130 : 143);
  }
});
