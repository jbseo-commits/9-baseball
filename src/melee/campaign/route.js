import { storagePrefix } from '../storage-scope.js';
import roster from '../../../docs/melee/enemy-roster/roster.json';

// Map positions (% of world-route.webp) on the island map's own landmarks: the walled gate, the hill road, the
// docks and the foundry, the arch ruins, the crystal mine, the chapel, the graveyard, the salt pans, the sea castle.
const landmarks = [
  [22, 60, 'gate'], [32, 27, 'high'], [40, 80, 'kiln'], [56, 74, 'cinder'],
  [39, 40, 'causeway'], [51, 22, 'quarry'], [62, 43, 'grave'], [72, 67, 'ashroad'],
  [84, 79, 'flats'], [86, 33, 'ironmile'],
];

export const ENEMIES = Object.fromEntries(roster.enemies.map((enemy) => [enemy.id, enemy]));
export const REGIONS = roster.families.map((family, index) => {
  const [x, y, backdrop] = landmarks[index];
  const ids = (suffixes) => suffixes.map((suffix) => `${family.id}-${suffix}`);
  return { ...family, x, y, backdrop, rows: [ids(['N01', 'N02']), ids(['N03', 'N04']), ids(['E01', 'E02', 'E03']), ids(['B01'])] };
});

export const emptyRoute = () => ({ region: 0, victories: {} });
const ROUTE_KEY = storagePrefix + 'melee:expedition:v1';

export function readRoute(storage) {
  let route = emptyRoute();
  try {
    const wins = JSON.parse((storage ?? window.localStorage).getItem(ROUTE_KEY));
    for (const [index, region] of REGIONS.entries()) {
      if (index > route.region) break;
      const visited = wins?.[region.id];
      if (!Array.isArray(visited)) break;
      for (const id of visited.slice(0, region.rows.length)) {
        const next = winEncounter(route, index, id);
        if (next === route) break;
        route = next;
      }
    }
  } catch {
    // Storage may be disabled. The expedition still works in the current tab.
  }
  return route;
}

export function saveRoute(route, storage) {
  try {
    (storage ?? window.localStorage).setItem(ROUTE_KEY, JSON.stringify(route.victories));
  } catch {
    // Retain the in-memory route if the browser cannot write a save.
  }
}

export function openEncounters(route, regionIndex) {
  const region = REGIONS[regionIndex];
  if (!region || regionIndex > route.region) return [];
  if (regionIndex < route.region) return region.rows.flat();
  return region.rows[route.victories[region.id]?.length ?? 0] ?? [];
}

export function winEncounter(route, regionIndex, enemyId) {
  if (regionIndex !== route.region || !openEncounters(route, regionIndex).includes(enemyId)) return route;
  const region = REGIONS[regionIndex];
  const visited = [...(route.victories[region.id] ?? []), enemyId];
  return {
    region: visited.length === region.rows.length ? regionIndex + 1 : regionIndex,
    victories: { ...route.victories, [region.id]: visited },
  };
}
