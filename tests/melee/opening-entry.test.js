// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { openingEntry, markIntroSeen } from '../../src/melee/campaign/world-lore.js';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it.each([true,false])('shares the story, keeping the last hand gesture separate starting in ego=%s', ego => {
  expect(openingEntry(ego, false)).toBe('intro');
  markIntroSeen(ego);
  expect(openingEntry(ego, false)).toBe('roster');
  expect(openingEntry(!ego, false)).toBe('intro-hand');
  markIntroSeen(!ego);
  expect(openingEntry(ego, false)).toBe('roster');
  expect(openingEntry(!ego, false)).toBe('roster');
});

it('never gates resume and respects existing single-marker profiles', () => {
  localStorage.setItem('melee:world-intro:v1','1');
  for (const ego of [true,false]) {
    expect(openingEntry(ego, true)).toBe('roster');
    expect(openingEntry(ego, false)).toBe('intro-hand');
  }
});
it('storage denial cannot block new play, skip, or resume', () => {
  const blocked = () => { throw Error('denied'); };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
  expect(openingEntry(true,false)).toBe('intro');
  expect(() => markIntroSeen(true)).not.toThrow();
  expect(openingEntry(false,true)).toBe('roster');
});
