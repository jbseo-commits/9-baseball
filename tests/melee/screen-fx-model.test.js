import { describe, expect, it } from 'vitest';
import {
  BASE_VIGNETTE, FLASH_CAP, HITSTOP_VIGNETTE, SHAKE_CAP,
  composeFlash, composeShake, parryPulseAlpha, vignetteOverlay,
} from '../../src/melee/stage/screen-fx-model.js';

describe('screen-space impact & atmosphere effect layer', () => {
  it('caps overlapping screen flashes to prevent harsh strobing and tightens under reducedMotion', () => {
    const stacked = [
      { t0: 0, dur: 0.2, alpha: 0.65, color: 0xffffff },
      { t0: 0.01, dur: 0.2, alpha: 0.8, color: 0xffe094 },
    ];
    const normal = composeFlash(stacked, 0.02, false);
    expect(normal.alpha).toBeLessThanOrEqual(FLASH_CAP.normal);
    expect(normal.alpha).toBeGreaterThan(0.2);
    expect(normal.color).toBe(0xffe094);

    const reduced = composeFlash(stacked, 0.02, true);
    expect(reduced.alpha).toBeLessThanOrEqual(FLASH_CAP.reduced);
    expect(composeFlash(stacked, 0.5, false).alpha).toBe(0);
  });

  it('preserves single-hit directional shake weight while softly capping stacked multi-hit volleys', () => {
    const single = composeShake([{ t0: 0, dur: 0.22, amp: 5, dir: 1, seed: 3 }], 0.01, { hitFeel: true });
    expect(Math.abs(single.sx)).toBeGreaterThan(1);
    expect(Math.abs(single.sx)).toBeLessThan(SHAKE_CAP.normal);

    const barrage = Array.from({ length: 8 }, (_, i) => ({ t0: 0, dur: 0.3, amp: 11, dir: 1, seed: i }));
    const bounded = composeShake(barrage, 0.01, { hitFeel: true, reducedMotion: false });
    expect(Math.abs(bounded.sx)).toBeLessThanOrEqual(SHAKE_CAP.normal);
    expect(Math.abs(bounded.sy)).toBeLessThanOrEqual(SHAKE_CAP.normal);

    const reduced = composeShake(barrage, 0.01, { hitFeel: true, reducedMotion: true });
    expect(Math.abs(reduced.sx)).toBeLessThanOrEqual(SHAKE_CAP.reduced);
    expect(Math.abs(reduced.sy)).toBeLessThanOrEqual(SHAKE_CAP.reduced);
  });

  it('pulses a subtle gold or teal rim-vignette on parry and expires cleanly', () => {
    const normal = parryPulseAlpha({ t0: 1, precise: false }, 1.04, false);
    expect(normal.active).toBe(true);
    expect(normal.color).toBe(0x7ef2df);
    expect(normal.alpha).toBeGreaterThan(0);
    expect(normal.alpha).toBeLessThanOrEqual(0.16);

    const precise = parryPulseAlpha({ t0: 1, precise: true }, 1.05, false);
    expect(precise.active).toBe(true);
    expect(precise.color).toBe(0xffe094);
    expect(precise.alpha).toBeGreaterThan(normal.alpha);
    expect(precise.alpha).toBeLessThanOrEqual(0.24);

    const reduced = parryPulseAlpha({ t0: 1, precise: true }, 1.05, true);
    expect(reduced.alpha).toBeLessThanOrEqual(0.08);

    const done = parryPulseAlpha({ t0: 1, precise: true }, 1.4, false);
    expect(done.active).toBe(false);
    expect(done.alpha).toBe(0);
  });

  it('tightens base vignette gently during hit-stop and smoothly ramps low-HP hurt overlay', () => {
    const idle = vignetteOverlay({ hpRatio: 1, hitstop: false, dt: 0.1, prev: { base: BASE_VIGNETTE, hurt: 0 } });
    expect(idle.base).toBeCloseTo(BASE_VIGNETTE);
    expect(idle.hurt).toBe(0);

    const frozen = vignetteOverlay({ hpRatio: 0.2, hitstop: true, hurtPulse: { t0: 1 }, now: 1.02, dt: 0.05, prev: { base: BASE_VIGNETTE, hurt: 0 } });
    expect(frozen.base).toBeGreaterThan(BASE_VIGNETTE);
    expect(frozen.base).toBeLessThanOrEqual(HITSTOP_VIGNETTE);
    expect(frozen.hurt).toBeGreaterThan(0);
    expect(frozen.hurt).toBeLessThan(0.46);
  });
});
