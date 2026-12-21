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

  it('bridges hero and liv prologues into Act 1 region and boss cuts without breaking generic fallback', () => {
    const stops = expeditionBattles(7, { fighter: 'hero', doctrine: 'red-oath' });
    const first = stops.findIndex((s) => s.act === 0);
    const boss = stops.findLastIndex((s) => s.act === 0);
    const heroRegion = stopCut(stops[first], ENEMIES[stops[first].enemy], undefined, 'hero');
    const heroBoss = stopCut(stops[boss], ENEMIES[stops[boss].enemy], undefined, 'hero');
    expect(heroRegion.lines.join(' ')).toContain('검의 문양');
    expect(heroBoss.speech).toContain('금지된 검');
    const livRegion = stopCut(stops[first], ENEMIES[stops[first].enemy], undefined, 'liv');
    const livBoss = stopCut(stops[boss], ENEMIES[stops[boss].enemy], undefined, 'liv');
    expect(livRegion.lines.join(' ')).toContain('이송 기록');
    expect(livRegion.lines.join(' ')).not.toMatch(/뱃사공|나룻배/);
    expect(livBoss.speech).toContain('기록에 없는 이름');
    const allRegions = ['hero', 'liv', 'karna', 'sera', 'ines'].map((id) => stopCut(stops[first], ENEMIES[stops[first].enemy], undefined, id).lines.join(' '));
    const allBosses = ['hero', 'liv', 'karna', 'sera', 'ines'].map((id) => stopCut(stops[boss], ENEMIES[stops[boss].enemy], undefined, id).speech);
    expect(new Set(allRegions).size).toBe(5);
    expect(new Set(allBosses).size).toBe(5);
    // Act 2 (KILN) and Act 3 (ASH) keep hero and liv threads connected
    const act2First = stops.findIndex((s) => s.act === 1);
    const act3First = stops.findIndex((s) => s.act === 2);
    const act2Boss = stops.findLastIndex((s) => s.act === 1);
    const act3Boss = stops.findLastIndex((s) => s.act === 2);
    expect(stopCut(stops[act2First], ENEMIES[stops[act2First].enemy], undefined, 'hero').lines.join(' ')).toContain('빗금');
    expect(stopCut(stops[act3First], ENEMIES[stops[act3First].enemy], undefined, 'hero').lines.join(' ')).toContain('이 검');
    expect(stopCut(stops[act2First], ENEMIES[stops[act2First].enemy], undefined, 'liv').lines.join(' ')).toContain('이송 수레');
    expect(stopCut(stops[act3First], ENEMIES[stops[act3First].enemy], undefined, 'liv').lines.join(' ')).toContain('이송 기록');
    // Act 2 and Act 3 bosses have distinct lines for all 5 fighters while keeping KILN-B01 non-verbal ceramic tone
    const act2Bosses = ['hero', 'liv', 'karna', 'sera', 'ines'].map((id) => stopCut(stops[act2Boss], ENEMIES[stops[act2Boss].enemy], undefined, id).speech);
    const act3Bosses = ['hero', 'liv', 'karna', 'sera', 'ines'].map((id) => stopCut(stops[act3Boss], ENEMIES[stops[act3Boss].enemy], undefined, id).speech);
    expect(new Set(act2Bosses).size).toBe(5);
    expect(new Set(act3Bosses).size).toBe(5);
    expect(stopCut(stops[act3Boss], ENEMIES[stops[act3Boss].enemy], undefined, 'hero').speech).toContain('네가 처음이 아니다');
    expect(stopCut(stops[act3Boss], ENEMIES[stops[act3Boss].enemy], undefined, 'liv').speech).toContain('지워진 이름');
  });
});
