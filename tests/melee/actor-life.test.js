import { describe, expect, it } from 'vitest';
import { Texture, TextureSource } from 'pixi.js';
import { CELL, PIVOT } from '../../src/melee/art/assets.js';
import { Actor, lifeAt } from '../../src/melee/stage/stage.js';

describe('idle life of a fighter', () => {
  it('advances the drawn pose and breathing on an actual actor through hit-stop and a turn reset', () => {
    const texture = new Texture({ source: new TextureSource({ width: 2 * CELL, height: CELL }) });
    const ready = { row: 'idle', loop: true, total: 0.2 };
    const strike = { row: 'strike', loop: false, total: 0.2, next: 'hero-ready' };
    const art = {
      frames: [{ key: 'idle:0', x: 0, y: 0 }, { key: 'idle:1', x: CELL, y: 0 }, { key: 'strike:0', x: 0, y: 0 }],
      clip: (pose) => pose === 'hero-ready' ? ready : strike,
      frameAt: (clip, t) => ({ i: clip === ready && t >= 0.1 ? 1 : 0 }),
    };
    const actor = new Actor(art, texture, texture, 0xffffff);
    actor.phase = 0;
    actor.setPose('hero-ready');
    actor.apply(0);
    actor.apply(0.125);
    expect(actor.cur).toEqual({ row: 'idle', i: 1 });
    expect(actor.sprite.scale.y).toBeGreaterThan(actor.k);

    actor.x = 110.4;
    actor.y = 240.7;
    actor.tweens = [{ shape: 'lean', t0: 0.1, dur: 0.3, dx: 3, dy: 2, rot: 0.2, dip: 0.15 }];
    actor.squash = { t0: 0.1, dur: 0.3, k: 0.16 };
    const before = actor.world(124, 63, 0.15);
    const age = actor.lifeTime;
    expect(actor.world(124, 63, 0.15)).toEqual(before);
    expect(actor.lifeTime).toBe(age);
    actor.apply(0.15);
    const drawn = actor.sprite.toGlobal({ x: 124 - PIVOT[0], y: 63 - PIVOT[1] });
    expect(before.x).toBeCloseTo(drawn.x, 5);
    expect(before.y).toBeCloseTo(drawn.y, 5);

    const height = actor.sprite.scale.y;
    actor.apply(0.15);
    expect(actor.sprite.scale.y).toBe(height);
    actor.clock.rebase(-0.125);
    actor.apply(0);
    expect(actor.cur).toEqual({ row: 'idle', i: 1 });

    actor.setPose('hero-strike-a', 0);
    expect(actor.cur).toEqual({ row: 'strike', i: 0 });
    actor.apply(0.25);
    expect(actor.pose).toBe('hero-ready');
  });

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
    const a = { alive: true, calm: 0, lastT: null, lifeTime: 0, phase: 0.7, pose: 'hero-ready' };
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
    const a = { alive: true, calm: 1, lastT: 5, lifeTime: 3, phase: 0, pose: 'hero-idle-a' };
    const life = (t) => Actor.prototype.life.call(a, t);
    const before = life(5);
    expect(life(5)).toEqual(before);
    const after = life(0);
    expect(Math.abs(after.breath - before.breath)).toBeLessThan(0.001);
  });
});
