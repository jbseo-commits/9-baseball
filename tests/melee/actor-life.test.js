import { describe, expect, it } from 'vitest';
import { Actor, lifeAt } from '../../src/melee/stage/stage.js';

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
  it('lets go of the breath when a turn rewinds actor time into a strike', () => {
    const a = { alive: true, calm: 0, lastT: null, clock: 0, phase: 0.7, pose: 'hero-ready' };
    const life = (t) => Actor.prototype.life.call(a, t);
    for (let t = 0; t <= 20; t += 1 / 60) life(t);
    expect(a.calm).toBeGreaterThan(0.99);
    a.pose = 'hero-strike-a';
    let last;
    for (let i = 0; i < 90; i += 1) last = life(i / 60);   // actor time restarts at 0 for the turn
    expect(a.calm).toBeLessThan(0.01);
    expect(last).toEqual({ breath: 0, lean: 0 });
  });
  it('holds still through a hit-stop and does not jump when time rewinds', () => {
    const a = { alive: true, calm: 1, lastT: 5, clock: 3, phase: 0, pose: 'hero-idle-a' };
    const life = (t) => Actor.prototype.life.call(a, t);
    const before = life(5);
    expect(life(5)).toEqual(before);
    const after = life(0);
    expect(Math.abs(after.breath - before.breath)).toBeLessThan(0.001);
  });
});
