import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  chooseRunRelic, chooseRunReward, chooseRunRoute, createRun, finishRunStop, readDeckRun, relicOptions,
  routeOptions, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles, routeLayer, routeSlot } from '../../src/melee/campaign/expedition.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { ROUTE_PATHS } from '../../src/melee/campaign/route-lore.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';

// 경로 지도 (작가 승인 2026-12-14 "b로가고"): each act is a small branching map; the player picks the road to the
// next stop after a win. Old saves without a route keep their seeded fights.

const won = (hp) => ({ player: { hp }, log: [] });
const storage = () => {
  const data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) });
};
/** Wins the current stop and takes any relic, leaving the run at the road choice (or the reward). */
function win(run, schedule) {
  let next = finishRunStop(run, run.index, schedule, won(80));
  if (next.relicPending) next = chooseRunRelic(next, next.index, relicOptions(next)[0].id);
  return next;
}

describe('the expedition route map (경로 지도 가안)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps every seeded schedule when no road is picked', () => {
    for (const seed of [1, 7, 11, 18, 99]) {
      expect(expeditionBattles(seed, { route: {} })).toEqual(expeditionBattles(seed));
      expect(expeditionBattles(seed, { route: { 1: 'NOPE', 2: 'KILN-E01' } })).toEqual(expeditionBattles(seed));
    }
  });

  it('opens two roads per act, each road leads to two of the three elites, and the gate and bosses stay single', () => {
    const stops = expeditionBattles(11);
    const bell = REGIONS.find(({ id }) => id === 'BELL');
    expect(routeSlot(stops, 0)).toEqual([null]);
    expect(routeSlot(stops, 1)).toEqual(bell.rows[0]);
    for (const [j, road] of bell.rows[0].entries()) {
      const picked = expeditionBattles(11, { route: { 1: road } });
      expect(picked[1].enemy).toBe(road);
      expect(routeSlot(picked, 2)).toEqual(bell.rows[2].slice(j, j + 2));
    }
    for (const [i, stop] of stops.entries()) {
      if (stop.endOfAct) expect(routeSlot(stops, i)).toEqual([stop.enemy]);
      if (stop.endOfAct) expect(ENEMIES[stop.enemy].tier).toBe('boss');
    }
    expect(routeLayer(stops, 2)).toEqual(bell.rows[2]);
    // The tier of each slot never changes, so relic grades and the 10-fight count stay as before.
    const routed = expeditionBattles(11, { route: { 1: bell.rows[0][1], 2: bell.rows[2][2], 4: 'KILN-N02', 5: 'KILN-E03' } });
    expect(routed.map((s) => ENEMIES[s.enemy]?.tier)).toEqual(stops.map((s) => ENEMIES[s.enemy]?.tier));
    expect(routed[2].enemy).toBe(bell.rows[2][2]);
    expect(routed[5].enemy).toBe('KILN-E03');
    // KILN's second road does not lead to its first elite.
    expect(routeSlot(routed, 5)).toEqual(['KILN-E02', 'KILN-E03']);
  });

  it('keeps a doctrine opening fixed and lets every elite follow it', () => {
    const doctrine = doctrinesFor('hero')[0].id;
    const stops = expeditionBattles(11, { fighter: 'hero', doctrine });
    expect(routeSlot(stops, 1)).toEqual([stops[1].enemy]);
    expect(routeSlot(stops, 2).length).toBeGreaterThanOrEqual(2);
  });

  it('asks for the road after a win, before the reward, and the reward briefs the picked enemy', () => {
    let run = createRun('sera', 11);
    let schedule = expeditionBattles(run.seed, run);
    run = win(run, schedule);
    const roads = routeOptions(run);
    expect(roads).toEqual(REGIONS.find(({ id }) => id === 'BELL').rows[0]);
    const pick = roads[1];
    expect(chooseRunRoute(run, run.index + 1, pick)).toBe(run);
    expect(chooseRunRoute(run, run.index, 'BELL-E01')).toBe(run);
    run = chooseRunRoute(run, run.index, pick);
    expect(run.route).toEqual({ 1: pick });
    expect(routeOptions(run)).toEqual([]);
    expect(chooseRunRoute(run, run.index, roads[0])).toBe(run);
    run = chooseRunReward(run, run.index, schedule[run.index], null);
    schedule = expeditionBattles(run.seed, run);
    expect(schedule[run.index].enemy).toBe(pick);

    run = win(run, schedule);
    const elites = routeOptions(run);
    expect(elites).toHaveLength(2);
    run = chooseRunRoute(run, run.index, elites[1]);
    expect(expeditionBattles(run.seed, run)[run.index + 1].enemy).toBe(elites[1]);
  });

  it('saves the picked roads and drops picks that are not open roads', () => {
    storage();
    let run = createRun('sera', 11);
    run = win(run, expeditionBattles(run.seed, run));
    const [road] = routeOptions(run);
    run = chooseRunRoute(run, run.index, road);
    saveDeckRun(run);
    expect(readDeckRun('sera').route).toEqual({ 1: road });

    saveDeckRun({ ...run, route: { 1: 'KILN-N01' } });
    const read = readDeckRun('sera');
    expect(read).toBeTruthy();
    expect(read.route).toBeUndefined();
    saveDeckRun({ ...run, route: undefined });
    expect(readDeckRun('sera')).toMatchObject({ index: run.index, pending: true });
  });

  it('gives every rotated road a place, a line and the body part its guard actually aims at first', () => {
    // 원정 길 순환: the seven regions that only rotated roads reach. The named part must be the roster target the
    // engine fires at, so the map never tells the player to guard the wrong place.
    const words = { 0: '왼 어깨', 1: '머리', 2: '오른 어깨', 3: '왼팔', 4: '가슴', 5: '오른팔', 6: '다리', 7: '배', 8: '다리' };
    const paths = new Set();
    for (const region of REGIONS.filter(({ id }) => !['BELL', 'KILN', 'ASH'].includes(id))) {
      for (const id of [...region.rows[0], ...region.rows[2]]) {
        expect(ROUTE_PATHS[id]?.path, id).toBeTruthy();
        expect(ROUTE_PATHS[id].line, id).toContain(words[ENEMIES[id].targetZones[0]]);
        expect(ROUTE_PATHS[id].line.length, id).toBeLessThanOrEqual(60);
        paths.add(ROUTE_PATHS[id].path);
      }
    }
    expect(paths.size).toBe(35);
  });

  it('gives every road a place and a line that names the body part its guard aims at', () => {
    const parts = ['머리', '어깨', '팔', '다리', '배', '얼굴'];
    for (const region of REGIONS.filter(({ id }) => ['BELL', 'KILN', 'ASH'].includes(id))) {
      for (const id of [...region.rows[0], ...region.rows[2]]) {
        expect(ROUTE_PATHS[id]?.path, id).toBeTruthy();
        expect(parts.some((part) => ROUTE_PATHS[id].line.includes(part)), id).toBe(true);
      }
    }
  });
});
