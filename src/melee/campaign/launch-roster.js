import { CARD_DEFS } from '../engine/content.js';
import { FIGHTERS } from '../engine/fighters.js';
import { TECHNIQUE_DRILLS } from './technique-drills.js';

// Only the public entry points are restricted. Keep all five fighters in the
// engine, including their art, recipes, saved expeditions and practice data.
const available = new Set(['hero', 'liv']);
export const canPlay = id => available.has(id);
export const PLAYABLE = FIGHTERS.filter(f => canPlay(f.id));
export const ROSTER = [...PLAYABLE, ...FIGHTERS.filter(f => !canPlay(f.id))];

export function playableSaves(readRun) {
  return Object.fromEntries(PLAYABLE.map(({ id }) => [id, readRun(id)]).filter(([, run]) => run));
}

// A blocked link must never become a new run in somebody else's save slot.
// Some practice links pick their own actor independently of the fighter parameter.
export function lockedEntry(params) {
  for (const field of ['fighter', 'finalDeck']) {
    if (params.has(field) && !canPlay(params.get(field))) return true;
  }
  if (params.get('exchange') === 'ash') return !canPlay('sera');
  const technique = params.get('technique');
  return Object.hasOwn(TECHNIQUE_DRILLS, technique) && !canPlay(CARD_DEFS[technique]?.owner);
}
