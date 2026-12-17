import { createCursor, seedFrom } from '../engine/rng.js';
import { ENEMIES, REGIONS } from './route.js';
import { doctrineOpening } from './deck-doctrines.js';

export const HIDDEN_ROAD = 'ASH-N03';

// A seeded coincidence is not a player decision. Keep the two old roads
// and all seed draws intact unless the player actually followed both clues.
export function tracedRoad(route) {
  return route?.[4] === 'KILN-N02' && route?.[5] === 'KILN-E03';
}

/** Each act's story region: its boss and goal (journey.js) stay; only the road leading to it varies. */
export const ACT_HOMES = ['BELL', 'KILN', 'ASH'];

/**
 * 원정 길 순환 (2026-12-17, 작가 승인): the regions an act's road (opening normal and elite) may run through, by where
 * they lie on the island painting. Act 1 is always the gate. Act 2 crosses the middle of the island to the kiln mother,
 * act 3 the east toward the bridge. A save without `regions` keeps the original three roads.
 */
export const ROAD_POOLS = [['BELL'], ['KILN', 'REEL', 'KITE', 'SCRIPT', 'GLASS'], ['ASH', 'ROOT', 'TIDE', 'NAIL']];

/** A new expedition's roads, from their own seed stream so every other draw of that seed stays as it was. */
export function pickRegions(seed) {
  const random = createCursor(seedFrom(`${seedFrom(seed)}:regions`));
  return ROAD_POOLS.map((pool) => pool[random.int(pool.length)]);
}

/** A saved run's roads, or undefined when they are not one region per act from that act's pool. */
export function validRegions(regions) {
  if (!Array.isArray(regions) || regions.length !== ROAD_POOLS.length) return undefined;
  return regions.every((id, act) => ROAD_POOLS[act].includes(id)) ? [...regions] : undefined;
}

const LEGACY_ROADS = ACT_HOMES;
const legacyRoads = (regions) => regions.every((id, act) => id === ACT_HOMES[act]);

/**
 * The expedition: three acts of [opening normal, elite, boss] (act one starts at the gate). Without a route each
 * slot is drawn from the seed as before, so old saves keep their fights. With `route` ({ [stopIndex]: enemyId },
 * 경로 지도 가안 2026-12-14) the player's pick replaces a slot when it is one of that slot's open roads.
 */
export function expeditionBattles(seed, { fighter, doctrine, route, regions } = {}) {
  const random = createCursor(seedFrom(seed));
  const roads = validRegions(regions) ?? LEGACY_ROADS;
  const stops = ACT_HOMES.flatMap((id, act) => {
    const home = REGIONS.find((entry) => entry.id === id);
    const road = REGIONS.find((entry) => entry.id === roads[act]);
    const pick = (ids) => ids[random.int(ids.length)];
    const enemies = [pick(road.rows[0]), pick(road.rows[2]), home.rows[3][0]];
    if (act === 0) enemies.unshift(null);
    return enemies.map((enemy, index) => ({
      enemy, act, region: index === enemies.length - 1 || enemy == null ? home : road, index,
      endOfAct: index === enemies.length - 1,
      seed: seedFrom(`${seed}:${act}:${index}`),
    }));
  });
  const opening = doctrineOpening(fighter, doctrine);
  if (opening) stops[1] = { ...stops[1], ...opening, region: REGIONS.find(({ id }) => id === opening.enemy.split('-')[0]) };
  if (route && typeof route === 'object') {
    for (let i = 1; i < stops.length; i += 1) {
      if (i === 7 && tracedRoad(route) && legacyRoads(roads)) stops[i].hidden = HIDDEN_ROAD;
      const chosen = route[i];
      if (typeof chosen === 'string' && chosen !== stops[i].enemy && routeSlot(stops, i).includes(chosen)) {
        stops[i] = { ...stops[i], enemy: chosen };
      }
    }
  }
  return stops;
}

/**
 * The roads open at one stop. An act's first fight offers its two road normals; its elite fight offers the two
 * elites the chosen road leads to (road j → elites j and j+1); the gate, a doctrine's fixed opening and the boss
 * have one road only.
 */
export function routeSlot(stops, i) {
  const stop = stops[i];
  if (!stop) return [];
  if (!stop.enemy || 'openingCards' in stop) return [stop.enemy];
  const tier = ENEMIES[stop.enemy]?.tier;
  const [roads, , elites] = stop.region.rows;
  if (tier === 'normal') return stop.hidden ? [...roads, stop.hidden] : [...roads];
  if (tier === 'elite') {
    const from = roads.indexOf(stops[i - 1]?.enemy);
    return from < 0 ? [...elites] : elites.slice(from, from + 2);
  }
  return [stop.enemy];
}

/** Every road of a slot, open or not, for drawing the act's map. */
export function routeLayer(stops, i) {
  const stop = stops[i];
  if (!stop?.enemy || 'openingCards' in stop) return [stop?.enemy ?? null];
  const tier = ENEMIES[stop.enemy]?.tier;
  if (tier === 'normal') return routeSlot(stops, i);
  if (tier === 'elite') return [...stop.region.rows[2]];
  return [stop.enemy];
}
