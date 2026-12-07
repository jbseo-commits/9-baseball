import { createCursor, seedFrom } from '../engine/rng.js';
import { REGIONS } from './route.js';
import { doctrineOpening } from './deck-doctrines.js';

const actRegions = ['BELL', 'KILN', 'ASH'];

export function expeditionBattles(seed, { fighter, doctrine } = {}) {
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
  return stops;
}
