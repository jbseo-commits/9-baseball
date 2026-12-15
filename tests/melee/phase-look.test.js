import { expect, it, vi } from 'vitest';
import { backdropTint, drawLock, planLight } from '../../src/melee/stage/phase-look.js';

it('grades the planning background, clears in 150 ms, and respects reduced motion', () => {
  expect(backdropTint(1)).toBe(0xbfd0e5);
  expect(backdropTint(0)).toBe(0xffffff);
  expect(planLight(1, false, .075, false)).toBeCloseTo(.5);
  expect(planLight(1, false, .15, false)).toBe(0);
  expect(planLight(0, true, .001, true)).toBe(1);
  expect(planLight(.8, false, .001, true)).toBe(0);
});

it('leaves the zone clear inside a short commitment ring', () => {
  const g = { arc: vi.fn().mockReturnThis(), stroke: vi.fn() };
  drawLock(g, { x: 23, y: 76 }, .04);
  expect(g.stroke).toHaveBeenCalledTimes(4);
  drawLock(g, { x: 23, y: 76 }, .15);
  expect(g.stroke).toHaveBeenCalledTimes(4);
});
