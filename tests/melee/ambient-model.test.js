import { describe, expect, it } from 'vitest';
import { BACKDROP_FX, BACKDROP_LIGHTS, flicker, fxFor, lampOnBody, lightsFor, smokePuff, streakRow } from '../../src/melee/stage/ambient-model.js';

describe('arena ambient light model', () => {
  it('has lamps inside the 480x270 frame for every backdrop, above their wet floor', () => {
    for (const [key, lights] of Object.entries(BACKDROP_LIGHTS)) {
      expect(lights.length, key).toBeGreaterThan(0);
      for (const l of lights) {
        expect(l.x).toBeGreaterThanOrEqual(0); expect(l.x).toBeLessThanOrEqual(480);
        expect(l.y).toBeLessThan(l.floor); expect(l.floor).toBeLessThan(270);
      }
    }
    expect(lightsFor('nowhere')).toBe(BACKDROP_LIGHTS.gate);
  });

  it('defines animated smoke/flame/mist points inside 480x270 for every backdrop', () => {
    for (const key of Object.keys(BACKDROP_LIGHTS)) {
      const fx = fxFor(key);
      expect(fx.smokes.length + fx.flames.length, key).toBeGreaterThan(0);
      for (const s of fx.smokes) {
        const p = smokePuff(s, 0, 12);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(480);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(270);
      }
    }
    expect(fxFor('nowhere')).toBe(BACKDROP_FX.gate);
  });

  it('breathes within bounds, in held 1/12 s steps, and is deterministic', () => {
    for (let t = 0; t < 20; t += 0.037) {
      const v = flicker(t, 2);
      expect(v).toBeGreaterThanOrEqual(0.62); expect(v).toBeLessThanOrEqual(1);
    }
    expect(flicker(1.001, 1)).toBe(flicker(1.08, 1));
    expect(flicker(3.5, 4)).toBe(flicker(3.5, 4));
  });

  it('lights a body from the side of the nearest lamp and fades with distance', () => {
    const lights = [{ x: 100, y: 120, color: 0xff0000, r: 30, floor: 150 }];
    const near = lampOnBody(lights, 130, 180), far = lampOnBody(lights, 420, 200);
    expect(near.side).toBe(-1);
    expect(near.color).toBe(0xff0000);
    expect(near.amount).toBeGreaterThan(far.amount);
    expect(far.amount).toBe(0);
  });

  it('shimmers the floor streak row by row without lighting every row', () => {
    const rows = Array.from({ length: 80 }, (_, r) => streakRow(r, 7, 1));
    expect(rows.some(Boolean)).toBe(true);
    expect(rows.every(Boolean)).toBe(false);
    expect(streakRow(10, 7, 1)).toBe(streakRow(10, 7, 1));
  });
});
