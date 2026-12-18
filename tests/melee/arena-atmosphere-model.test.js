import { describe, expect, it } from 'vitest';
import {
  ARENA_ATMOSPHERE,
  atmosphereFor,
  emittersFor,
  lowHpPulse,
  makeParticle,
  silhouetteRim,
} from '../../src/melee/stage/arena-atmosphere-model.js';
import { vignetteOverlay } from '../../src/melee/stage/screen-fx-model.js';
import { BACKDROP_FX, BACKDROP_LIGHTS } from '../../src/melee/stage/ambient-model.js';
import { VALUE_MASS } from '../../src/melee/stage/value-mass-model.js';

const ARENAS = ['gate', 'kiln', 'high', 'grave', 'ash', 'camp'];

describe('arena-atmosphere-model', () => {
  it('defines distinct, valid atmospheric profiles for all six arenas', () => {
    const precipitations = new Set();
    for (const key of ARENAS) {
      const atm = ARENA_ATMOSPHERE[key];
      expect(atm, `${key} profile exists`).toBeDefined();
      expect(atm.vignetteColor).toBe(VALUE_MASS[key].frame);
      expect(atm.alpha).toHaveLength(3);
      expect(atm.speed).toHaveLength(3);
      expect(atm.len).toHaveLength(3);
      expect(atm.count).toBeGreaterThan(0);
      expect(atm.emberRate).toBeGreaterThan(0);
      expect(atm.burstDecalAmp).toBeGreaterThan(0);
      precipitations.add(atm.precipitation);
    }
    expect(precipitations.size).toBe(6);
  });

  it('falls back to gate atmosphere for unknown arena keys', () => {
    expect(atmosphereFor('unknown')).toBe(ARENA_ATMOSPHERE.gate);
    expect(atmosphereFor(undefined)).toBe(ARENA_ATMOSPHERE.gate);
  });

  it('derives emitter coordinates directly from BACKDROP_FX flames or BACKDROP_LIGHTS', () => {
    for (const key of ARENAS) {
      const emitters = emittersFor(key);
      const fx = BACKDROP_FX[key];
      if (fx.flames?.length) {
        expect(emitters).toEqual(fx.flames.map((f) => [f.x, f.y]));
      } else {
        expect(emitters).toEqual(BACKDROP_LIGHTS[key].map((l) => [l.x, l.y]));
      }
      expect(emitters.length).toBeGreaterThan(0);
    }
    expect(emittersFor('unknown')).toEqual(emittersFor('gate'));
  });

  it('spawns falling particles above the viewport and rising particles below it', () => {
    const rand = () => 0.5;
    const falling = makeParticle(ARENA_ATMOSPHERE.gate, 0, false, rand, 480, 270);
    expect(falling.y).toBeLessThan(0);
    expect(falling.tier).toBe(2);
    expect(falling.near).toBe(true);

    const rising = makeParticle(ARENA_ATMOSPHERE.kiln, 3, false, rand, 480, 270);
    expect(rising.y).toBeGreaterThan(270);
    expect(rising.tier).toBe(0);
    expect(rising.near).toBe(false);

    const scattered = makeParticle(ARENA_ATMOSPHERE.ash, 1, true, rand, 480, 270);
    expect(scattered.y).toBe(135);
    expect(scattered.tier).toBe(1);
  });

  it('computes a calm low-HP pulse that is silent above 35% HP and steady under reducedMotion', () => {
    expect(lowHpPulse(1, 1.0)).toBe(0);
    expect(lowHpPulse(0.35, 1.0)).toBe(0);
    expect(lowHpPulse(0.1, 0.0, false)).toBeGreaterThan(0);

    const a = lowHpPulse(0.15, 0.0, false);
    const b = lowHpPulse(0.15, 0.25, false);
    expect(Math.abs(a - b)).toBeGreaterThan(0.05);

    const rmA = lowHpPulse(0.15, 0.0, true);
    const rmB = lowHpPulse(0.15, 0.25, true);
    expect(rmA).toBe(rmB);
    expect(rmA).toBeGreaterThan(0);
  });

  it('respects arena-specific baseRest in vignetteOverlay', () => {
    const res = vignetteOverlay({
      hpRatio: 1,
      hitstop: false,
      baseRest: 0.78,
      prev: { base: 0.78, hurt: 0 },
      dt: 1 / 60,
    });
    expect(res.base).toBeCloseTo(0.78, 5);
    expect(res.hurt).toBe(0);

    const hit = vignetteOverlay({
      hpRatio: 1,
      hitstop: true,
      baseRest: 0.78,
      prev: { base: 0.78, hurt: 0 },
      dt: 1,
    });
    expect(hit.base).toBeCloseTo(0.88, 5);
  });

  it('lifts dark-arena rim separation cleanly without exceeding restrained ceilings', () => {
    const grave = silhouetteRim('grave', 0);
    const ash = silhouetteRim('ash', 0);
    const kiln = silhouetteRim('kiln', 0);
    const high = silhouetteRim('high', 0);
    expect(grave.alpha).toBeGreaterThan(high.alpha);
    expect(ash.alpha).toBeGreaterThan(high.alpha);
    expect(kiln.alpha).toBeGreaterThan(high.alpha);
    expect(grave.ambientFloor).toBeGreaterThan(high.ambientFloor);
    for (const key of ARENAS) {
      const full = silhouetteRim(key, 1);
      expect(full.alpha).toBeLessThanOrEqual(0.68);
      expect(full.alpha).toBeGreaterThanOrEqual(0.30);
    }
  });
});
