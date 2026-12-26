import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import map from '../../assets/melee/prologue/last-boat.json';

const png = file => { const p = decodePNG(readFileSync('assets/melee/' + file)); return { ...p, data: Buffer.from(p.data) }; };

it.each(['hero', 'liv'])('움직임을 줄여도 %s는 같은 사람이다', id => {
  vi.stubGlobal('window', globalThis.window ?? { matchMedia: () => ({ matches: false }) });
  const at = reducedMotion => new MeleeStage(null, { reducedMotion, heroArt: FIGHTER_ART[id], reel: true, flow: true });
  const calm = at(true), full = at(false);
  expect(calm.heroArt.reelUrl).toBe(full.heroArt.reelUrl);
  expect(calm.heroArt.clip('hero-ready').row).toBe(full.heroArt.clip('hero-ready').row);
  expect(calm.flowOn).toBe(false);
  vi.unstubAllGlobals();
});

it('리브의 눈물은 눈에서 턱까지 이어지며 내려온다', () => {
  const { data, width } = png('prologue/last-boat.png'), [x, y, w, h, n] = map.frames.tear;
  const lengths = Array.from({ length: n }, (_, i) => {
    let last = 0;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (data[((y + v) * width + x + i * (w + 2) + u) * 4 + 3]) last = v;
    return last;
  });
  expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
  expect(new Set(lengths).size).toBe(n);
});

it.each(['hand-painted/liv-livCoil', 'hand-painted/liv-hookReap', 'hand-painted/liv-livBleed', 'travel/liv'])('%s에 초록 옷이나 초록 눈이 없다', file => {
  const { data } = png(file + '.png');
  let green = 0, seen = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { seen++; if (data[i + 1] > data[i] + 12 && data[i + 1] > data[i + 2] + 12) green++; }
  expect(green / seen).toBeLessThan(.005);
});
