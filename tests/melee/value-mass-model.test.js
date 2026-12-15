import { describe, expect, it } from 'vitest';
import { VALUE_MASS, massAt, massFade, massPixels, massPresetFor, massTint, poolKeep } from '../../src/melee/stage/value-mass-model.js';
import { STAGE_IDS } from '../../src/melee/stage/parallax-model.js';

const kiln = VALUE_MASS.kiln;
const mean = (pts) => pts.reduce((sum, [x, y]) => sum + massAt(kiln, x, y).alpha, 0) / pts.length;
const grid = (x0, x1, y0, y1, step = 6) => {
  const pts = [];
  for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) pts.push([x, y]);
  return pts;
};

describe('value masses (trial A)', () => {
  it('shades only the foundry; every other arena draws as before', () => {
    expect(Object.keys(VALUE_MASS)).toEqual(['kiln']);
    for (const key of Object.keys(STAGE_IDS)) expect(massPresetFor(key)).toBe(key === 'kiln' ? kiln : null);
    expect(massPresetFor('nowhere')).toBeNull();
  });

  it('keeps every shade between clear and opaque', () => {
    for (const [x, y] of grid(0, 480, 0, 270, 5)) {
      for (const v of Object.values(massAt(kiln, x, y))) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('leaves the fighters\' floor and the painting\'s lights bright and darkens the sky, sides and near floor', () => {
    expect(massAt(kiln, 240, 216).alpha).toBeLessThan(0.05);
    expect(massAt(kiln, 420, 140).alpha).toBeLessThan(0.1);
    expect(massAt(kiln, 100, 40).alpha).toBeLessThan(0.15);
    expect(massAt(kiln, 240, 4).alpha).toBeGreaterThan(0.5);
    expect(massAt(kiln, 4, 120).alpha).toBeGreaterThan(0.4);
    expect(massAt(kiln, 240, 268).alpha).toBeGreaterThan(massAt(kiln, 240, 216).alpha + 0.2);
    // the lane where the fighters stand stays far lighter than the sky band above it
    expect(mean(grid(120, 360, 180, 240))).toBeLessThan(mean(grid(0, 480, 0, 60)) / 3);
  });

  it('clears a pool most at its centre and not at all past its rim', () => {
    const pool = [{ x: 10, y: 10, rx: 10, ry: 5, keep: 0.8 }];
    expect(poolKeep(pool, 10, 10)).toBeCloseTo(0.8);
    expect(poolKeep(pool, 15, 10)).toBeLessThan(0.8);
    expect(poolKeep(pool, 21, 10)).toBe(0);
  });

  it('keeps the haze below the fighters\' heads and the dark frame over the sky', () => {
    expect(massAt(kiln, 240, 50).haze).toBe(0);
    expect(massAt(kiln, 240, 50).frame).toBeGreaterThan(0.5);
    expect(massAt(kiln, 200, 160).haze).toBeGreaterThan(0.3);
  });

  it('bakes each shade in hard pixel steps of its own single colour', () => {
    const W = 48, H = 27;
    const levels = new Set(Array.from({ length: kiln.steps + 1 }, (_, i) => Math.round((255 * i) / kiln.steps)));
    for (const layer of ['haze', 'frame']) {
      const bytes = massPixels(kiln, layer, W, H);
      expect(bytes.length).toBe(W * H * 4);
      expect(massPixels(kiln, layer, W, H)).toEqual(bytes);
      for (let i = 0; i < bytes.length; i += 4) {
        expect(levels.has(bytes[i + 3])).toBe(true);
        if (bytes[i + 3]) expect((bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]).toBe(kiln[layer]);
      }
    }
  });

  it('tints scenery grey, darker in the shaded sky than on the fighters\' floor', () => {
    const sky = massTint(kiln, 240, 10);
    const floor = massTint(kiln, 240, 216);
    for (const t of [sky, floor]) expect([(t >> 16) & 255, (t >> 8) & 255, t & 255].every((c) => c === (t & 255))).toBe(true);
    expect(sky & 255).toBeLessThan(floor & 255);
    expect(floor & 255).toBeGreaterThan(240);
  });

  it('sinks midground props into the haze but leaves them whole where there is none', () => {
    expect(massFade(kiln, 240, 30)).toBe(1);
    expect(massFade(kiln, 200, 160)).toBeLessThan(0.75);
    expect(massFade(kiln, 200, 160)).toBeGreaterThan(0.5);
  });
});
