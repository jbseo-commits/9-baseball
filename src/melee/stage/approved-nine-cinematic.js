import { defenseBeats } from './defense-flow.js';

// The optional gallery retains the full-scene original. Battle poses use a separate transparent actor sheet.
export const APPROVED_NINE_FRAME_COUNT = 16;
export const APPROVED_NINE_FRAME_SECONDS = 0.11;

export function hasEarnedFullNine(events) {
  const volley = events.find((e) => e.type === 'volley');
  const shots = events.filter((e) => e.type === 'shot');
  if (!volley?.defense || shots.length !== 9) return false;
  if (new Set(shots.map((shot) => shot.zone)).size !== 9 || shots.some((shot) => shot.playerDamage > 0)) return false;
  if (events.some((e) => ['cancel', 'interrupt', 'enemyPhase'].includes(e.type))) return false;
  const beats = defenseBeats(events, volley.defense);
  return beats.get(shots[8])?.allZones === true;
}
