import { storagePrefix } from '../storage-scope.js';
import { trustAfterClear, validTrust } from '../engine/ego.js';

// 원정 안의 신뢰는 원정 저장(run.trust)에 있다. 여기에는 완주한 뒤 다음 원정으로 가져갈 몫만 남긴다.
// 다음 원정에서 지면 사라진다: 이어 가려면 다시 완주해야 한다.
const key = fighter => storagePrefix + 'melee:trust:v1:' + fighter;

export function readKeptTrust(fighter) {
  try { return validTrust(JSON.parse(localStorage.getItem(key(fighter)))) ?? 0; } catch { return 0; }
}

export function settleTrust(fighter, won, trust) {
  try {
    const kept = won ? trustAfterClear(trust) : 0;
    if (kept) localStorage.setItem(key(fighter), JSON.stringify(kept));
    else localStorage.removeItem(key(fighter));
  } catch { /* 저장할 수 없으면 다음 원정은 0에서 시작한다. */ }
}
