// Independent narrative evidence; never mutates combat or expedition saves.
export const NARRATIVE_KEY = 'melee:narrative:v1:hero';
export const GATE_EVENTS = Object.freeze(['BS_S01', 'BS_S02', 'BS_S03', 'BS_S04', 'BS_S05', 'BS_CAMP01']);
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

export const NARRATIVE_LABELS = Object.freeze({
  BS_S01: '낯선 손과 문설주의 빗금',
  BS_S02: '관문의 사수와 끊어진 종줄',
  BS_S03: '부러진 활 옆의 검집',
  BS_S04: '아이에게 받은 나무 활',
  BS_S05: '첫 관문 보스 승리',
  BS_CAMP01: '첫 모닥불의 기억',
});
export function firstCampPending(seen) {
  return seen.includes('BS_S05') && !seen.includes('BS_CAMP01');
}
