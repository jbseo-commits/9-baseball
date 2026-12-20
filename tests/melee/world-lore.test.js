import { describe, expect, it } from 'vitest';
import { BOSS_LINES, REGION_LORE, WORLD_INTRO, openingPage, stopCut } from '../../src/melee/campaign/world-lore.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';

describe('the world is told, not left to guess', () => {
  it('the opening states the law that makes everyone fight at range, and leaves who bound them open', () => {
    const text = WORLD_INTRO.flatMap((s) => s.lines).join(' ');
    for (const word of ['스무 걸음', '굳는다', '멀리서 쏘는 무기', '묶인', '아무도 말하지 않는다', '굳지 않는']) expect(text).toContain(word);
    // The fighter has not been chosen. The sentry may own a sword, but
    // awakening with one would contradict Liv's first grip on her glaive.
    expect(WORLD_INTRO.slice(0,3).every(page => page.lines.join(' ').includes('빵'))).toBe(true);
    const last = WORLD_INTRO.length-1;
    expect(openingPage(last,false).lines.join(' ')).toContain('손을 쥐었다 펴');
    expect(openingPage(last,true).lines.join(' ')).toContain('제멋대로 주먹을');
    for (const ego of [false,true]) {
      expect(openingPage(last,ego).lines.join(' ')).not.toMatch(/칼|장병기|갈고리|검은 검사|리브|첫 종이 되돌려/);
    }
  });

  it('every act of the expedition opens with its region and ends with its boss, each with its own words', () => {
    const stops = expeditionBattles(7, { fighter: 'hero', doctrine: 'red-oath' });
    const cuts = stops.map((stop) => stopCut(stop, ENEMIES[stop.enemy]));
    const acts = [0, 1, 2];
    for (const act of acts) {
      const first = stops.findIndex((s) => s.act === act);
      const last = stops.findLastIndex((s) => s.act === act);
      expect(cuts[first]).toMatchObject({ kicker: expect.stringContaining(`${act + 1}막`), lines: REGION_LORE[stops[first].region.id] });
      expect(cuts[last]).toMatchObject({ enemy: stops[last].enemy, title: ENEMIES[stops[last].enemy].name });
      expect(BOSS_LINES[stops[last].enemy]).toBeTruthy();
    }
    expect(cuts.filter(Boolean)).toHaveLength(6);
  });
});
