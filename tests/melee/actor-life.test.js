import { describe, expect, it } from 'vitest';
import { lifeAt } from '../../src/melee/stage/stage.js';

describe('idle life of a fighter', () => {
  it('stays within about 1.5 px at the crown of a 125 px figure and never sinks below the drawn height', () => {
    for (let t = 0; t < 30; t += 0.05) {
      const { breath, lean } = lifeAt(t, 1.3);
      expect(breath).toBeGreaterThanOrEqual(0);
      expect(breath * 125).toBeLessThanOrEqual(1.6);
      expect(Math.abs(Math.tan(lean)) * 125).toBeLessThanOrEqual(1.6);
    }
  });
  it('fades out with its weight so strikes and hits keep the artist frames exactly', () => {
    expect(lifeAt(7.3, 0.4, 0)).toEqual({ breath: 0, lean: 0 });
    const half = lifeAt(7.3, 0.4, 0.5), full = lifeAt(7.3, 0.4, 1);
    expect(half.breath).toBeCloseTo(full.breath / 2);
  });
});
