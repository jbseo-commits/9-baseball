// 이번 턴에 줄 피해의 예상 범위. 따로 셈하지 않고 엔진의 commitTurn을 그대로 돌려 본다.
// 주사위는 화면용으로 정해 둔 것만 쓴다. 전투의 실제 rng는 읽지 않으므로 결과를 미리 알려 주지 않는다.
import { commitTurn } from '../engine/index.js';

const ROLLS = Array.from({ length: 40 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);

/** { min, max, kill } kill: 'sure' 모두 처치, 'maybe' 일부 처치. 낼 수 없는 계획이면 null. */
export function dealForecast(battle, plan, analysis, touch = false) {
  if (!analysis?.valid || battle.phase !== 'plan') return null;
  let min = Infinity, max = 0, kills = 0;
  // 손으로 패링하는 전투는 하나도 못 맞춘 턴부터 모두 맞춘 턴까지가 범위다
  const hands = touch ? [{ marks: [] }, { marks: Array(16).fill('hit') }] : [null];
  for (const rng of ROLLS) for (const hand of hands) {
    let state;
    // 보조 표시일 뿐이다. 셈하지 못하면 숫자를 숨기고 전투는 그대로 둔다
    try { ({ state } = commitTurn({ ...battle, rng }, plan, hand)); } catch { return null; }
    const dealt = battle.enemy.hp - state.enemy.hp;
    min = Math.min(min, dealt);
    max = Math.max(max, dealt);
    kills += state.phase === 'won';
  }
  return { min, max, kill: kills === ROLLS.length * hands.length ? 'sure' : kills ? 'maybe' : null };
}

export function dealText({ min, max, kill }) {
  const range = min === max ? `${max}` : `${min}~${max}`;
  return `줄 피해 ${range}${kill === 'sure' ? ' · 처치' : kill === 'maybe' ? ' · 처치 가능' : ''}`;
}

/** 결정할 수 없는 이유를 버튼에 들어갈 길이로. 자세한 말은 버튼 위의 안내가 한다. */
export function blockReason(battle, analysis, reserve) {
  if (analysis.valid) return null;
  const [error = ''] = analysis.errors;
  if (error.includes('기력이 부족')) return `기력 ${analysis.cost - battle.energy} 부족`;
  if (reserve && error.startsWith(reserve.name)) return reserve.needs.replace('정밀 받기가 아닌 ', '') + ' 필요';
  return '낼 수 없음';
}
