import { createCursor, seedFrom } from '../engine/rng.js';
import { REGIONS } from './route.js';
import { doctrineOpening } from './deck-doctrines.js';

const actRegions = ['BELL', 'KILN', 'ASH'];

// The route has four stops in act one. The fork replaces only the first patrol in act two.
export const KILN_ENTRANCE = 4;

function groundPatrol(stops) {
  // Both elite routes have an authored ground attack. Never repeat the following elite.
  const enemy = stops[KILN_ENTRANCE + 1].enemy === 'KILN-E03' ? 'KILN-E02' : 'KILN-E03';
  return { ...stops[KILN_ENTRANCE], enemy };
}

export function kilnRoadStops(stops) {
  return [{ id: 'volley', stop: stops[KILN_ENTRANCE] }, { id: 'ground', stop: groundPatrol(stops) }];
}

export function expeditionBattles(seed, { fighter, doctrine, kilnRoad } = {}) {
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
  if (kilnRoad === 'ground') stops[KILN_ENTRANCE] = groundPatrol(stops);
  return stops;
}
