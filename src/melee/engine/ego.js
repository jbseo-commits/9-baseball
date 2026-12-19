// 에고 모드 (가안, 시뮬레이션 전용). 사람은 손패를 놓지 않고 "지시"만 내린다. 캐릭터는 자기 성향(에고)으로
// 매 턴 계획을 고르고, 지시는 그 성향을 끌어당길 뿐이다. 성향과 크게 어긋나는 지시는 보이는 조건에서 거부된다.
// 엔진 규칙·저장 스키마는 건드리지 않는다: 이 모듈은 bots.js의 후보 계획과 점수만 다시 쓴다.

import { candidatePlans, scorePlan } from './bots.js';

// 성향: 점수 가중치의 배율. risk = 맞는 피해를 얼마나 무겁게 보나, move = 거리 좁히기, finisher = 마무리 욕심.
export const EGO_PERSONAS = {
  hero: { risk: 0.45, move: 2.2, finisher: 1.8, precise: 0 },
  liv: { risk: 2.6, move: 0.35, finisher: 0.6, precise: 6 },
};

// 사람의 지시. 성향 배율에 곱해진다. free = 맡긴다(성향 그대로).
export const EGO_ORDERS = {
  free: { risk: 1, move: 1, finisher: 1, precise: 0 },
  hold: { risk: 2.4, move: 0.35, finisher: 0.6, precise: 0 },
  press: { risk: 0.5, move: 2.4, finisher: 1.6, precise: 0 },
  precise: { risk: 1.2, move: 0.8, finisher: 1, precise: 10 },
};

const BASE_MOVE = { far: 14, mid: 18, close: 10 };

/** 성향 × 지시 → scorePlan 옵션과 정밀 가산점. sync(0..1)가 높을수록 계획이 기본 최적(greedy)에 가까워진다. */
export function egoWeights(fighter, order = 'free', sync = 0) {
  const p = EGO_PERSONAS[fighter] ?? EGO_PERSONAS.hero;
  const o = EGO_ORDERS[order] ?? EGO_ORDERS.free;
  const k = Math.max(0, Math.min(1, sync));
  const toward = (v, target) => v + (target - v) * k;
  const risk = toward(p.risk * o.risk, 1);
  const move = toward(p.move * o.move, 1);
  const finisher = toward(p.finisher * o.finisher, 1);
  const precise = toward(p.precise + o.precise, 0);
  const moveValue = Object.fromEntries(Object.entries(BASE_MOVE).map(([d, v]) => [d, v * move]));
  return { risk, moveValue, finisherValue: finisher, precise };
}

/** 지시가 거부되는가. 무작위 없이 보이는 상태로만 정한다: 플레이어가 패턴을 익힐 수 있어야 한다. */
export function egoRefusal(state, fighter, order, trust = 0) {
  if (order === 'free') return null;
  const hp = state.player.hp / state.player.maxHp;
  const t = Math.max(0, Math.min(1, trust));
  if (fighter === 'hero') {
    // 자존심: 아직 버틸 만한데 물러서라는 지시는 싫다.
    if (order === 'hold' && hp > 0.5 + 0.4 * t) return 'pride';
    // 맞붙은 거리에서 정밀하게 기다리라는 건 참지 못한다.
    if (order === 'precise' && state.distance === 'close' && t < 0.6) return 'impatience';
  }
  if (fighter === 'liv') {
    // 두려움: 다친 몸으로 파고들라는 지시는 거절한다.
    if (order === 'press' && hp < 0.75 - 0.45 * t) return 'fear';
    // 먼 거리에서 무작정 돌진하라는 건 이유가 있어야 한다.
    if (order === 'press' && state.distance === 'far' && t < 0.3) return 'doubt';
  }
  return null;
}

function best(state, plans, weights) {
  let top = null;
  let topScore = -Infinity;
  for (const p of plans) {
    let sc = scorePlan(state, p.a, weights);
    if (weights.precise && p.a.preciseZone != null) sc += weights.precise;
    if (sc > topScore) { topScore = sc; top = p; }
  }
  return top?.plan ?? { covers: [], mods: [], move: false, finisher: false };
}

/** 한 턴의 결정: 거부되면 성향 그대로(free) 둔다. */
export function egoDecide(state, { fighter = state.player.fighter, order = 'free', trust = 0, sync = 0 } = {}) {
  const refused = egoRefusal(state, fighter, order, trust);
  const used = refused ? 'free' : order;
  const plan = best(state, candidatePlans(state), egoWeights(fighter, used, sync));
  return { plan, refused, order: used };
}

/** 턴 결과로 일치율 변화. 지시를 따라 잘 막으면 오르고, 거부했다가 맞으면 내려간다. */
export function syncDelta(before, after, { refused, order }) {
  const taken = before.player.hp - after.player.hp;
  const dealt = before.enemy.hp - after.enemy.hp;
  if (refused) return taken > 0 ? -0.08 : 0.02;
  if (order === 'free') return 0;
  return dealt > taken ? 0.06 : taken > 10 ? -0.03 : 0.01;
}
