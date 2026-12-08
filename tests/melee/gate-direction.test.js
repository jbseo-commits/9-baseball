import { describe, expect, it, vi } from 'vitest';
import { StoryClock, gateShot, wakingArt, dialogueZoom } from '../../src/melee/stage/prologue/direction.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

const shots = ['wake','rise','courtyard','arrows','marks','door','water','knock','warning','face','signal-water','signal-knock','ankle','cooperate','secured','reunion-water','reunion-knock','map'];
describe('gate direction clock', () => {
  it.each(['reunion-water', 'reunion-knock', 'map'])('%s includes both speakers and every rear weapon on tall portrait phones', (id) => {
    const camera = gateShot(id).events.filter((e) => e.type === 'camera').at(-1).value;
    for (const [width, height] of [[390,844], [390,900], [360,800]]) {
      const fit = (height - Math.min(280, height * .34) - 60) / 270;
      const half = width / (2 * fit * dialogueZoom(camera.z, width, fit));
      expect(camera.x - half).toBeLessThanOrEqual(60);
      // Sera stands 13px farther away to keep her shield off the map; her rear bound is x275.
      expect(camera.x + half).toBeGreaterThanOrEqual(277);
    }
  });
  it.each(shots)('%s skip preserves all final world changes without playing delayed audio', async (id) => {
    const natural = [], skipped = [];
    const a = new StoryClock((e) => natural.push(e));
    const b = new StoryClock((e) => skipped.push(e));
    const done = a.start(gateShot(id)); a.advance(20); await expect(done).resolves.toBe(true);
    const fast = b.start(gateShot(id)); const before = skipped.length; b.skip(); await expect(fast).resolves.toBe(true);
    expect(skipped.slice(before).some((e) => e.type === 'sound')).toBe(false);
    expect(skipped.filter((e) => e.type !== 'sound')).toEqual(natural.filter((e) => e.type !== 'sound'));
  });
  it('cancels stale completion and never emits cues twice', async () => {
    const apply = vi.fn(); const clock = new StoryClock(apply);
    const old = clock.start(gateShot('water')); const active = clock.start(gateShot('secured'));
    await expect(old).resolves.toBe(false); clock.advance(20); await expect(active).resolves.toBe(true);
    const calls = apply.mock.calls.length; clock.skip(); clock.advance(20); expect(apply).toHaveBeenCalledTimes(calls);
    expect(apply.mock.calls.some(([cue]) => cue.type === 'returnWater')).toBe(false);
  });
  it('shows cooperation before the safety clamp and does not cut the rope before a real combat result', () => {
    const events = gateShot('secured').events;
    expect(events.find((e) => e.type === 'cooperate').at).toBeLessThan(events.find((e) => e.type === 'secured').at);
    expect(events.some((e) => e.type === 'cut')).toBe(false);
  });
  it.each(Object.values(FIGHTER_ART))('uses $id authored poses to recover without rotating a flat portrait', (art) => {
    const wake = wakingArt(art).clip('hero-rise'); const down = art.clip('hero-down');
    expect(wake.frames.map((f) => [f.x,f.y])).toEqual([...down.frames].reverse().map((f) => [f.x,f.y]));
    expect(wake.next).toBe('hero-ready'); expect(wake.loop).toBe(false);
    const rest = wakingArt(art).clip('hero-rest');
    expect(rest.frames[0]).toMatchObject({ ...art.clip('hero-victory').frames.at(-1), d: 1 });
    expect(rest.next).toBeNull();
  });
});
