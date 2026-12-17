import { createCursor, seedFrom } from '../engine/rng.js';
import { ENEMIES, REGIONS } from './route.js';
import { doctrineOpening } from './deck-doctrines.js';

export const HIDDEN_ROAD = 'ASH-N03';

// A seeded coincidence is not a player decision. Keep the two old roads
// and all seed draws intact unless the player actually followed both clues.
export function tracedRoad(route) {
  return route?.[4] === 'KILN-N02' && route?.[5] === 'KILN-E03';
}

const actRegions = ['BELL', 'KILN', 'ASH'];

/**
 * The expedition: three acts of [opening normal, elite, boss] (act one starts at the gate). Without a route each
 * slot is drawn from the seed as before, so old saves keep their fights. With `route` ({ [stopIndex]: enemyId },
 * 경로 지도 가안 2026-12-14) the player's pick replaces a slot when it is one of that slot's open roads.
 */
export function expeditionBattles(seed, { fighter, doctrine, route } = {}) {
  const random = createCursor(seedFrom(seed));
  const stops = actRegions.flatMap((id, act) => {
    const region = REGIONS.find((entry) => entry.id === id);
    const pick = (ids) => ids[random.int(ids.length)];
    const enemies = [pick(region.rows[0]), pick(region.rows[2]), region.rows[3][0]];
    if (act === 0) enemies.unshift(null);
    return enemies.map((enemy, index) => ({
      enemy, act, region, index,
      endOfAct: index === enemies.length - 1,
      seed: seedFrom(`${seed}:${act}:${index}`),
    }));
  });
  const opening = doctrineOpening(fighter, doctrine);
  if (opening) stops[1] = { ...stops[1], ...opening, region: REGIONS.find(({ id }) => id === opening.enemy.split('-')[0]) };
  if (route && typeof route === 'object') {
    for (let i = 1; i < stops.length; i += 1) {
      if (i === 7 && tracedRoad(route)) stops[i].hidden = HIDDEN_ROAD;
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
