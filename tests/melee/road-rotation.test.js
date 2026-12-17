import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRun, readDeckRun, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import {
  ACT_HOMES, HIDDEN_ROAD, ROAD_POOLS, expeditionBattles, pickRegions, routeLayer, validRegions,
} from '../../src/melee/campaign/expedition.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { MAP_POINTS, fallLines, mapPoint } from '../../src/melee/campaign/journey.js';
import { DECK_DOCTRINES, doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { PLAYABLE } from '../../src/melee/campaign/launch-roster.js';

// 원정 길 순환 (작가 승인 2026-12-17 "Approve act rotation"): each new expedition takes its own road through the
// middle (act 2) and the east (act 3). Act 1, the three story bosses and every old save stay as they were.

const storage = () => {
  const data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) });
};
const combos = () => ROAD_POOLS[1].flatMap((mid) => ROAD_POOLS[2].map((east) => ['BELL', mid, east]));
const familyOf = (id) => id?.split('-')[0];

describe('expedition road rotation (원정 길 순환)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('draws the roads from their own seed stream, deterministically, one per act from that act\'s pool', () => {
    const seen = new Set();
    for (let seed = 1; seed <= 300; seed += 1) {
      const regions = pickRegions(seed);
      expect(pickRegions(seed)).toEqual(regions);
      expect(validRegions(regions)).toEqual(regions);
      seen.add(regions.join());
    }
    // all 20 pairs turn up, so no road is dead weight
    expect(seen.size).toBe(ROAD_POOLS[1].length * ROAD_POOLS[2].length);
  });

  it('keeps every old schedule when the roads are the home regions or missing', () => {
    for (const seed of [1, 7, 11, 53, 99]) {
      const legacy = expeditionBattles(seed);
      expect(expeditionBattles(seed, { regions: ACT_HOMES })).toEqual(legacy);
      expect(expeditionBattles(seed, { regions: ['BELL', 'NAIL', 'KILN'] })).toEqual(legacy); // invalid → legacy
      expect(legacy.map((s) => familyOf(s.enemy) ?? 'gate')).toEqual(['gate', 'BELL', 'BELL', 'BELL', 'KILN', 'KILN', 'KILN', 'ASH', 'ASH', 'ASH']);
    }
  });

  it('rotates only the road fights: same tiers, same story bosses, the boss stop stays in its home region', () => {
    const legacy = expeditionBattles(11);
    for (const regions of combos()) {
      const stops = expeditionBattles(11, { regions });
      expect(stops.map((s) => ENEMIES[s.enemy]?.tier)).toEqual(legacy.map((s) => ENEMIES[s.enemy]?.tier));
      expect(stops.filter((s) => s.endOfAct).map((s) => s.enemy)).toEqual(['BELL-B01', 'KILN-B01', 'ASH-B01']);
      for (const stop of stops) {
        if (stop.enemy == null || stop.endOfAct) expect(stop.region.id).toBe(ACT_HOMES[stop.act]);
        else expect(familyOf(stop.enemy)).toBe(regions[stop.act]);
        if (!stop.endOfAct && stop.enemy) expect(stop.region.id).toBe(regions[stop.act]);
      }
    }
  });

  it('opens the hidden road only on the original kiln and ash roads', () => {
    const traced = { 4: 'KILN-N02', 5: 'KILN-E03' };
    expect(expeditionBattles(11, { route: traced })[7].hidden).toBe(HIDDEN_ROAD);
    expect(expeditionBattles(11, { route: traced, regions: ['BELL', 'KILN', 'TIDE'] })[7].hidden).toBeUndefined();
    expect(expeditionBattles(11, { route: traced, regions: ['BELL', 'REEL', 'ASH'] })[7].hidden).toBeUndefined();
  });

  it('saves the roads with the run, rejects a tampered set and reads an old save as the original roads', () => {
    storage();
    const run = { ...createRun('sera', 11), regions: ['BELL', 'GLASS', 'NAIL'] };
    saveDeckRun(run);
    const read = readDeckRun('sera');
    expect(read.regions).toEqual(['BELL', 'GLASS', 'NAIL']);
    expect(expeditionBattles(read.seed, read)[4].region.id).toBe('GLASS');

    saveDeckRun({ ...run, regions: ['BELL', 'ASH', 'KILN'] });
    expect(readDeckRun('sera')).toBeNull();
    saveDeckRun({ ...run, regions: 'GLASS' });
    expect(readDeckRun('sera')).toBeNull();

    saveDeckRun({ ...run, regions: undefined });
    const old = readDeckRun('sera');
    expect(old).toBeTruthy();
    expect(old.regions).toBeUndefined();
    expect(expeditionBattles(old.seed, old)).toEqual(expeditionBattles(11, { fighter: 'sera' }));
  });

  it('draws every road on its own region\'s landmark, apart from its neighbours and inside the painting', () => {
    const fallbacks = [[24, 70], [50, 74], [66, 62]].map(String);
    for (const regions of combos()) {
      const stops = expeditionBattles(11, { regions });
      for (const act of [1, 2]) {
        const ids = [...new Set(stops.flatMap((s, i) => (s.act === act ? routeLayer(stops, i) : [])))];
        const points = ids.map((id) => mapPoint(id, act));
        for (const [k, [x, y]] of points.entries()) {
          expect(fallbacks, ids[k]).not.toContain(String([x, y]));
          expect(x).toBeGreaterThanOrEqual(4); expect(x).toBeLessThanOrEqual(96);
          expect(y).toBeGreaterThanOrEqual(8); expect(y).toBeLessThanOrEqual(94);
          for (const [x2, y2] of points.slice(k + 1)) expect(Math.hypot(x - x2, y - y2), ids[k]).toBeGreaterThan(4);
        }
      }
    }
    // the authored points of the original roads stay where they were
    for (const id of ['KILN-N01', 'ASH-E02', 'BELL-N02']) expect(mapPoint(id, 1)).toBe(MAP_POINTS[id]);
  });

  it('names the rotated road a fallen expedition fell on, and keeps the authored names otherwise', () => {
    const glass = REGIONS.find(({ id }) => id === 'GLASS');
    expect(fallLines(1, glass.zone).lines[0]).toContain(glass.zone);
    expect(fallLines(1).lines[0]).toContain('식은 가마 언덕의 재');
  });

  it('reaches 54 of the 80 enemies with the launch fighters, 55 with ines (counted, not estimated)', () => {
    const reach = (fighters) => {
      const ids = new Set([HIDDEN_ROAD]);
      for (const regions of combos()) {
        const stops = expeditionBattles(11, { regions });
        for (const i of stops.keys()) for (const id of routeLayer(stops, i)) if (id) ids.add(id);
      }
      for (const fighter of fighters) {
        for (const { id } of doctrinesFor(fighter)) ids.add(expeditionBattles(11, { fighter, doctrine: id })[1].enemy);
      }
      return ids;
    };
    expect(Object.keys(ENEMIES).length).toBe(80);
    // before rotation: 6 + 6 + 6 + the hidden road = 19 (+ ines's TIDE-N03 opening)
    expect(reach(PLAYABLE.map(({ id }) => id)).size).toBe(54);
    expect(reach(Object.keys(DECK_DOCTRINES)).size).toBe(55);
  });
});
