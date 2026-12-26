// 무대, 표식, 판정의 시험은 고정된 옛 공격 묶음으로 본다 (연습 모드가 지금도 쓰는 길).
// 실제 전투의 고유 기믹은 enemy-rules.test.js가 본다.
import { loadEncounter as load } from '../../src/melee/art/encounter-assets.js';

export async function loadEncounter(...args) {
  const assets = await load(...args);
  return { ...assets, encounter: { ...assets.encounter, rule: false } };
}
