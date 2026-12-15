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
  it('has a preset for every arena and none for an unknown key', () => {
    expect(Object.keys(VALUE_MASS).sort()).toEqual(Object.keys(STAGE_IDS).sort());
    for (const key of Object.keys(STAGE_IDS)) expect(massPresetFor(key)).toBe(VALUE_MASS[key]);
    expect(massPresetFor('nowhere')).toBeNull();
  });

  it('keeps the foundry preset as the first trial shipped it', () => {
    expect(kiln).toMatchObject({
      frame: 0x0c0806, haze: 0x5a4a40, steps: 6,
      top: { y0: 20, y1: 104, alpha: 0.88, ease: 0.8 }, front: { y0: 214, y1: 262, alpha: 0.7 },
      sides: { from: 110, to: 210, alpha: 0.6 }, mid: { y0: 88, y1: 212, edge: 18, alpha: 0.44 },
    });
    expect(kiln.pools).toEqual([{ x: 420, y: 140, rx: 80, ry: 86, keep: 0.95 }, { x: 100, y: 40, rx: 42, ry: 36, keep: 0.85 }]);
  });

  for (const [key, preset] of Object.entries(VALUE_MASS)) {
    it(`${key}: keeps the fighters' floor and every painted light clear, and the sky darker than the lane`, () => {
      const at = (pts) => pts.reduce((sum, [x, y]) => sum + massAt(preset, x, y).alpha, 0) / pts.length;
      expect(massAt(preset, 240, 216).alpha).toBeLessThan(0.05);
      for (const p of preset.pools) expect(massAt(preset, p.x, p.y).alpha).toBeLessThan(0.2);
      // arenas whose sky is their big light (escarpment, graveyard) press it less, so the margin is looser than the foundry's
      expect(at(grid(120, 360, 180, 240))).toBeLessThan(at(grid(0, 480, 0, 60)) * 0.6);
      expect(massAt(preset, 240, 268).alpha).toBeGreaterThan(massAt(preset, 240, 216).alpha + 0.2);
    });

    it(`${key}: a near-black frame and a grey mid-value haze, so no enemy family's colour washes over the scene`, () => {
      const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      const lum = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
      const chroma = (c) => Math.max(...rgb(c)) - Math.min(...rgb(c));
      expect(lum(preset.frame)).toBeLessThan(0.08);
      expect(lum(preset.haze)).toBeGreaterThan(0.2);
      expect(lum(preset.haze)).toBeLessThan(0.4);
      expect(chroma(preset.haze)).toBeLessThanOrEqual(32);
      for (const [x, y] of grid(0, 480, 0, 270, 12)) {
        for (const v of Object.values(massAt(preset, x, y))) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    });
  }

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
