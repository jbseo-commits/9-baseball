// Independent narrative evidence; never mutates combat or expedition saves.
export const NARRATIVE_KEY = 'melee:narrative:v1:hero';
export const GATE_EVENTS = Object.freeze(['BS_S01', 'BS_S02', 'BS_S03', 'BS_S04', 'BS_S05']);
export function readNarrative(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage.getItem(NARRATIVE_KEY));
    if (value?.version === 1 && Array.isArray(value.seen)) {
      return { version: 1, seen: [...new Set(value.seen.filter(id => GATE_EVENTS.includes(id)))] };
    }
  } catch { /* missing or inaccessible storage */ }
  return { version: 1, seen: [] };
}
export function recordGateEvent(id, storage = globalThis.localStorage) {
  if (!GATE_EVENTS.includes(id)) return false;
  try {
    const state = readNarrative(storage);
    if (!state.seen.includes(id)) storage.setItem(NARRATIVE_KEY, JSON.stringify({ ...state, seen: [...state.seen, id] }));
    return true;
  } catch { return false; }
}
