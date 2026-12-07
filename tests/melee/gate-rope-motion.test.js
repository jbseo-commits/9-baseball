import { describe, expect, it } from 'vitest';
import { CLEAT, cordCurve, gateRig } from '../../src/melee/stage/prologue/rope.js';
import { exitFrame, yeonPose, YEON_INSIDE, YEON_OUTSIDE, WALK_FRAMES } from '../../src/melee/stage/prologue/yeon-motion.js';

describe('gate cord physical continuity', () => {
  it('keeps every long strand behind the actors and only releases the cut section', () => {
    const before = gateRig({ flags: { tension: true } });
    const after = gateRig({ flags: { cut: true, secured: true }, open: 1, cutTime: 3 });
    expect([...before, ...after].every((path) => path.layer === 'back')).toBe(true);
    for (const paths of [before, after]) {
      const bell = paths.find((path) => path.id === 'bell');
      expect(bell.points[0]).toEqual(CLEAT); expect(bell.points.at(-1)).toEqual([278, 63]);
    }
    expect(after.some((path) => path.id === 'ankle')).toBe(false);
    expect(after.find((path) => path.id === 'cut-end').points.at(-1)[1]).toBeGreaterThanOrEqual(233);
    expect(after.find((path) => path.id === 'door').points[0][1]).toBeGreaterThan(210);
  });
  it('has curved slack on the pixel grid and fixed ends even with wind', () => {
    const points = cordCurve([50, 120], [150, 120], 12, 2.3, 2);
    expect(points[0]).toEqual([50, 120]); expect(points.at(-1)).toEqual([150, 120]);
    expect(Math.max(...points.map((p) => p[1]))).toBeGreaterThan(128);
    expect(points.flat().every(Number.isInteger)).toBe(true);
  });
});

describe('Yeon authored exit', () => {
  it('uses both foot contacts and passing poses while moving from threshold to foreground', () => {
    expect([0, .225, .45, .675].map((t) => exitFrame(t).frame)).toEqual(WALK_FRAMES);
    expect(exitFrame(0)).toMatchObject(YEON_INSIDE);
    expect(exitFrame(2)).toMatchObject({ ...YEON_OUTSIDE, frame: 'rest', outside: true });
    const states = [0, .3, .7, 1.1, 1.5, 1.8, 2].map(exitFrame);
    for (let i = 1; i < states.length; i++) {
      expect(states[i].x).toBeGreaterThanOrEqual(states[i - 1].x);
      expect(states[i].y).toBeGreaterThanOrEqual(states[i - 1].y);
    }
  });
  it('rises before walking and unfolds the map before presenting it', () => {
    expect([0, .3, .6].map((t) => yeonPose('release', t))).toEqual(['release', 'rise', 'upright']);
    expect([0, .8].map((t) => yeonPose('handoff', t))).toEqual(['unfold', 'map']);
  });
});
