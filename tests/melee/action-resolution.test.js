import { expect, it } from 'vitest';
import { restorePlanResolution, trackActionResolution } from '../../src/melee/stage/action-resolution.js';

function stage(resolution = 1, fitScale = 1.355) {
  return { app: { renderer: { resolution } }, script: {}, fitScale };
}

it('ignores isolated misses, a background tab, planning and normal 24–60 Hz frames', () => {
  const s = stage();
  for (const dt of [90, 90, 90, 16, 16, 33, 41.7, 90, 90, 90, 450, 450, 450, 450]) trackActionResolution(s, dt);
  s.script = null;
  for (let i = 0; i < 20; i++) trackActionResolution(s, 87);
  expect(s.app.renderer.resolution).toBe(1);
});

it('keeps the source grid and restores the original resolution at the next plan or skip', () => {
  const s = stage(2);
  for (let i = 0; i < 4; i++) trackActionResolution(s, 86);
  expect(s.app.renderer.resolution * s.fitScale * 1.25).toBeCloseTo(1);
  for (let i = 0; i < 12; i++) trackActionResolution(s, 16);
  expect(s.app.renderer.resolution * s.fitScale * 1.25).toBeCloseTo(1);
  restorePlanResolution(s);
  expect(s.app.renderer.resolution).toBe(2);
  expect(s.latePaints).toBe(0);
  restorePlanResolution(s);
  expect(s.app.renderer.resolution).toBe(2);
});

it('never upscales a narrow canvas or downsamples a large screen below the floor', () => {
  for (const [k, expected] of [[.76, 1], [.91, 1], [4, .55]]) {
    const s = stage(1, k);
    for (let i = 0; i < 10; i++) trackActionResolution(s, 66);
    expect(s.app.renderer.resolution).toBe(expected);
  }
});
