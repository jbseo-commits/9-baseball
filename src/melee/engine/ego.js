// 에고 모드 (가안, 시뮬레이션 전용, 게임에 연결 안 됨). 사람은 손패를 놓지 않고 "지시"만 내린다.
// 캐릭터는 매 턴 스스로 계획을 고르지만 상태로 발동하는 버릇(에고)이 있다. 지시는 버릇 한 갈래를 누른다.
// 버릇이 발동하는 바로 그 순간, 신뢰가 낮으면 지시를 거부한다: 무작위 없음, 화면에 보이는 상태만 쓴다.
// 엔진 규칙·저장 스키마는 건드리지 않는다. bots.js의 후보 계획과 점수만 쓴다.

import { candidatePlans, scorePlan } from './bots.js';

const hpRatio = (state) => state.player.hp / state.player.maxHp;
const wasHit = (state) => !!state.log.at(-1)?.shots?.some((s) => s.endsWith(':hit'));

// 버릇: when(state)이면 filter를 통과하는 계획만 고른다. kind는 그 버릇을 누르는 지시의 갈래.
export const TENDENCIES = {
  showoff: { kind: 'urge', when: (s) => s.distance === 'close', filter: ({ a }) => a.finisher || a.move },
  berserk: { kind: 'urge', when: (s) => wasHit(s), filter: ({ a }) => a.move || a.finisher, opts: { moveValue: 30 } },
  homeward: { kind: 'urge', when: (s) => s.distance === 'close', filter: ({ a }) => a.finisher || a.move, opts: { finisherValue: 3 } },
  despair: { kind: 'urge', when: (s) => wasHit(s) && hpRatio(s) < 0.5, filter: ({ a }) => a.move || a.finisher, opts: { moveValue: 30 } },
  hesitate: { kind: 'doubt', when: (s) => s.distance !== 'close', filter: ({ a }) => !a.move },
  bravado: { kind: 'pride', when: (s) => hpRatio(s) > 0.7, filter: ({ plan }) => plan.covers.length <= 1 },
};

// 인물별 버릇 (가안: 성격 묘사는 작가 확정 전).
export const EGO_PERSONAS = {
  hero: ['showoff', 'berserk', 'bravado'],
  liv: ['hesitate', 'homeward', 'despair'],
};

// 지시 = 누르는 버릇 갈래. free = 맡긴다.
export const EGO_ORDERS = {
  free: null,
  hold: 'urge', // 버텨
  press: 'doubt', // 몰아쳐
  guard: 'pride', // 굳혀
};

/** 지시가 이번 턴에 거부되는가. 눌러야 할 버릇이 지금 발동 중이고, 신뢰가 그 강도를 못 넘으면 거부. */
export function egoRefusal(state, fighter, order, trust = 0) {
  const kind = EGO_ORDERS[order];
  if (!kind) return null;
  const t = Math.max(0, Math.min(1, trust));
  const firing = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].kind === kind && TENDENCIES[n].when(state));
  if (!firing.length) return null;
  const hp = hpRatio(state);
  // 자존심: 맞고도 멀쩡하면 물러서지 않는다 / 두려움: 다친 몸으로는 파고들지 않는다 / 자만: 멀쩡하면 가드를 안 굳힌다.
  if (kind === 'urge' && wasHit(state) && hp > 0.5 + 0.45 * t) return { reason: 'pride', tendency: firing[0] };
  if (kind === 'doubt' && hp < 0.8 - 0.5 * t) return { reason: 'fear', tendency: firing[0] };
  if (kind === 'pride' && hp > 0.9 + 0.1 * t) return { reason: 'scorn', tendency: firing[0] };
  return null;
}

function best(state, plans, opts = {}) {
  let top = null;
  let topScore = -Infinity;
  for (const p of plans) {
    const sc = scorePlan(state, p.a, opts);
    if (sc > topScore) { topScore = sc; top = p; }
  }
  return top?.plan ?? { covers: [], mods: [], move: false, finisher: false };
}

/** 패턴을 읽는 사람의 지시(시뮬레이션용): 지금 발동하는 버릇 중 가장 앞선 갈래를 누른다. */
export function readerOrder(state, fighter) {
  const firing = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].when(state)).map((n) => TENDENCIES[n].kind);
  for (const [order, kind] of Object.entries(EGO_ORDERS)) if (kind && firing.includes(kind)) return order;
  return 'free';
}

/** 한 턴의 결정. united(합일)면 버릇 없이 최선의 판단을 한다. */
export function egoDecide(state, { fighter = state.player.fighter, order = 'free', trust = 0, united = false } = {}) {
  const all = candidatePlans(state);
  if (united) return { plan: best(state, all), refused: null, active: [], held: [] };
  const refused = egoRefusal(state, fighter, order, trust);
  const suppressed = refused ? null : EGO_ORDERS[order];
  const firing = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].when(state));
  const active = firing.filter((n) => TENDENCIES[n].kind !== suppressed);
  const held = firing.filter((n) => TENDENCIES[n].kind === suppressed);
  let plans = all;
  let opts = {};
  for (const n of active) {
    const kept = plans.filter(TENDENCIES[n].filter);
    if (kept.length) { plans = kept; opts = { ...opts, ...TENDENCIES[n].opts }; }
  }
  return { plan: best(state, plans, opts), refused, active, held };
}

/** 일치율 변화(0..1). 지시가 통해 잘 싸우면 오르고, 거부하고 맞으면 크게 떨어진다. */
// 버릇을 실제로 눌렀던 턴만 신뢰가 오간다: 아무것도 누르지 않은 지시로 일치율을 쌓을 수 없다.
export function syncDelta(before, after, { refused, held = [] }) {
  const taken = before.player.hp - after.player.hp;
  const dealt = before.enemy.hp - after.enemy.hp;
  if (refused) return taken > 0 ? -0.15 : 0.05;
  if (!held.length) return 0;
  return dealt >= taken ? 0.2 : taken > 12 ? -0.08 : 0.05;
}
