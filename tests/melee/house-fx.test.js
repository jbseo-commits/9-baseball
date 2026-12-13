import { describe, expect, it } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { clash, dust, impact } from '../../src/melee/stage/house-fx.js';

const lit = (frame) => {
  const out = [];
  for (const [i, c] of frame.color.entries()) if (c) out.push([i % frame.w, Math.floor(i / frame.w)]);
  return out;
};
const shot = (fx, at, x = 240, y = 150) => {
  const inst = createFx(fx, { x, y, seed: 7, power: 1.5 });
  let t = 0;
  while (t < at) { inst.update(1 / 60); t += 1 / 60; }
  const frame = createFrame(480, 270);
  inst.draw(frame);
  return { frame, inst };
};

describe('house contact effects', () => {
  it.each([['clash', clash], ['impact', impact], ['dust', dust]])('%s draws near its anchor, then ends empty', (_n, fx) => {
    const early = lit(shot(fx, 0.05).frame);
    expect(early.length).toBeGreaterThan(10);
    expect(early.every(([x, y]) => Math.abs(x - 240) < 90 && Math.abs(y - 150) < 70)).toBe(true);
    const { frame, inst } = shot(fx, fx.meta.duration + 0.05);
    expect(lit(frame).length).toBe(0);
    expect(inst.done()).toBe(true);
  });

  it.each([['clash', clash], ['impact', impact], ['dust', dust]])('%s is the same for the same seed', (_n, fx) => {
    const a = shot(fx, 0.08).frame, b = shot(fx, 0.08).frame;
    expect(Array.from(a.color)).toEqual(Array.from(b.color));
  });

  it('a heavier blow reaches further than a light one', () => {
    const span = (power) => {
      const inst = createFx(impact, { x: 240, y: 150, seed: 3, power });
      inst.update(0.03);
      const frame = createFrame(480, 270);
      inst.draw(frame);
      return Math.max(...lit(frame).map(([x, y]) => Math.hypot(x - 240, y - 150)));
    };
    expect(span(2)).toBeGreaterThan(span(0.3));
  });
});
