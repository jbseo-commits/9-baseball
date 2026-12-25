import { storagePrefix } from '../storage-scope.js';
const key = storagePrefix + 'melee:combat-settings:v1';
export function readCombatSettings() {
  try {
    const pref = JSON.parse(localStorage.getItem(key));
    return { muted: pref?.muted === true, speed: pref?.speed === 2 ? 2 : 1,
      autoParry: pref?.autoParry === true, touches: Math.min(9, Number(pref?.touches) || 0) };
  } catch { return { muted: false, speed: 1, autoParry: false, touches: 0 }; }
}

export function rememberCombatSetting(change) {
  try { localStorage.setItem(key, JSON.stringify({ ...readCombatSettings(), ...change })); }
  catch { /* Optional preference. Run progress is stored separately. */ }
}

// Returns and unlocks are shared with manual play. Only the first actual
// order window at this fighter's gate counts as seeing the Ego prompt.
const signalKey = fighter => storagePrefix + 'melee:ego-gate:v1:' + fighter;

export function needsGateSignal(fighter) {
  try { return localStorage.getItem(signalKey(fighter)) !== '1'; }
  catch { return true; }
}

export function rememberGateSignal(fighter) {
  try { localStorage.setItem(signalKey(fighter), '1'); }
  catch { /* Optional cue can safely reappear when storage is unavailable. */ }
}
