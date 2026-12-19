// 에고 모드 (?ego=1, 가안). 사람은 지시만 고르고, 전투는 캐릭터가 스스로 둔다. 화면 문구는 시스템 표기만 쓴다:
// 인물 대사는 작가 승인 전까지 넣지 않는다.
import { EGO_ORDERS, EGO_PERSONAS, TENDENCIES, syncDelta } from '../engine/ego.js';

export function egoModeOn(search = '') {
  return new URLSearchParams(search).get('ego') === '1';
}

export const ORDER_LABEL = { free: '맡긴다', hold: '버텨', press: '몰아쳐', guard: '굳혀' };
export const ORDER_HINT = { free: '버릇대로', hold: '충동 억제', press: '머뭇 억제', guard: '자만 억제' };
export const TENDENCY_LABEL = { showoff: '과시', berserk: '격분', despair: '자포자기', hesitate: '머뭇거림', bravado: '자만', homeward: '조급' };
// 버릇이 손패를 어떻게 바꾸는지 한 줄로: "왜 한 장만/아무것도 안 내나"가 고장 아닌 성격으로 읽히게.
export const TENDENCY_DOES = {
  showoff: '붙으면 마무리만 노린다', berserk: '맞으면 돌진한다', despair: '반피에 맞으면 돌진한다',
  hesitate: '먼 거리에서 발을 안 뗀다', bravado: '멀쩡하면 가드 한 장만', homeward: '붙으면 서둘러 끝낸다',
};
export const REFUSAL_LABEL = { pride: '자존심', fear: '두려움', scorn: '오만' };
export const EGO_ORDER_KEYS = Object.keys(EGO_ORDERS);

/** 그 인물에게 누를 버릇이 있는 지시만: 아무것도 못 누르는 버튼은 고장처럼 보인다. */
export function egoOrdersFor(fighter) {
  const kinds = new Set((EGO_PERSONAS[fighter] ?? []).map((n) => TENDENCIES[n].kind));
  return EGO_ORDER_KEYS.filter((key) => !EGO_ORDERS[key] || kinds.has(EGO_ORDERS[key]));
}

/** 지금 상태에서 발동할 버릇들 (결정 전 조짐). */
export function egoStirring(state) {
  return (EGO_PERSONAS[state.player.fighter] ?? []).filter((n) => TENDENCIES[n].when(state));
}

/** 결정 직후 화면에 띄울 한 줄. 거부 > 따름 > 버릇 순으로 하나만. */
export function egoNoteFor(decision, order, name) {
  if (decision.refused) {
    return { tone: 'refuse', head: `거부 · ${REFUSAL_LABEL[decision.refused.reason]}`, sub: `${name} · ${TENDENCY_LABEL[decision.refused.tendency]} — '${ORDER_LABEL[order]}' 무시` };
  }
  if (decision.held?.length) return { tone: 'obey', head: `따름 · ${ORDER_LABEL[order]}`, sub: `${TENDENCY_LABEL[decision.held[0]]} 억제` };
  if (decision.active?.length) return { tone: 'tell', head: `버릇 · ${TENDENCY_LABEL[decision.active[0]]}`, sub: `${name} · ${TENDENCY_DOES[decision.active[0]]}` };
  return null;
}

/** 한 턴이 끝난 뒤 일치율. 1에 닿으면 합일: 그 전투가 끝날 때까지 버릇 없이 싸운다. */
export function egoAfterTurn(sync, before, after, decision) {
  const delta = syncDelta(before, after, decision);
  const next = Math.max(0, Math.min(1, sync + delta));
  return { sync: next, delta, united: next >= 1 };
}

/** 다음 턴을 스스로 두기까지의 숨: 보는 재미를 위해 짧게, 그래도 지시를 바꿀 틈은 남긴다. */
/** 버릇이 꿈틀대는 턴은 숨을 길게: 지시를 바꿀 틈이자 "또 저러나" 하는 긴장. */
export function egoBeat(speed, stirring = false) {
  const base = speed >= 2 ? 650 : 1100;
  return stirring ? base + 900 : base;
}

/** 그녀가 손패를 고르는 순서: 가드 한 장씩 → 보조 카드 → 행동. 마지막 단계가 실제로 낼 계획이다. */
export function egoSteps(plan) {
  const steps = [];
  let at = { covers: [], mods: [], move: false, finisher: false };
  for (const cover of plan.covers) { at = { ...at, covers: [...at.covers, cover] }; steps.push(at); }
  for (const mod of plan.mods) { at = { ...at, mods: [...at.mods, mod] }; steps.push(at); }
  const last = steps.at(-1);
  if (!last || JSON.stringify(last) !== JSON.stringify(plan)) steps.push(plan);
  return steps;
}

/** 한 장 놓는 간격(ms). 보는 재미: 빠르되 눈으로 따라갈 수 있게. */
export function egoStepMs(speed) {
  return speed >= 2 ? 300 : 480;
}

/**
 * 그녀의 커서가 이번 턴에 하는 일 (제멋대로 원정대식 "자기 커서" 연출을 우리 손패에 맞춤).
 * 몸에서 나온 줄 끝의 커서가 손패를 훑고, 고른 카드를 집어 자기 몸 부위에 꽂는다. 거부면 먼저 사람의 지시를 쳐낸다.
 * 반환: 시각(ms)순 사건 목록과 총 길이. 좌표는 화면에서 그때그때 찾는다(대상만 적는다).
 */
export function egoTimeline(plan, { refused = false, decoy = null, think = 400, speed = 2 } = {}) {
  const move = speed >= 2 ? 240 : 380;
  const hover = speed >= 2 ? 190 : 300;
  const events = [];
  let t = 0;
  const at = (kind, target, extra = {}) => events.push({ t, kind, target, ...extra });
  at('show', { type: 'body' });
  t += think;
  if (refused) {
    at('move', { type: 'order' }); t += move;
    at('slap', { type: 'order' }); t += hover * 2;
  }
  at('move', { type: 'hand' }); t += move;
  if (decoy) { at('move', { type: 'card', source: decoy }); t += move; at('hover', { type: 'card', source: decoy }); t += hover * 2; }
  let partial = { covers: [], mods: [], move: false, finisher: false };
  for (const cover of plan.covers) {
    at('move', { type: 'card', source: cover.source }); t += move;
    at('grab', { type: 'card', source: cover.source }); t += hover;
    at('move', { type: 'zone', zone: cover.zone }, { carry: cover.source }); t += move;
    partial = { ...partial, covers: [...partial.covers, cover] };
    at('drop', { type: 'zone', zone: cover.zone }, { plan: partial }); t += hover;
  }
  for (const mod of plan.mods) {
    at('move', { type: 'card', source: mod }); t += move;
    partial = { ...partial, mods: [...partial.mods, mod] };
    at('tap', { type: 'card', source: mod }, { plan: partial }); t += hover;
  }
  if (JSON.stringify(partial) !== JSON.stringify(plan)) {
    at('move', { type: 'body' }); t += move;
    at('tap', { type: 'body' }, { plan }); t += hover;
  }
  at('move', { type: 'body' }); t += move;
  at('commit', { type: 'body' }); t += 120;
  return { events, total: t };
}

/** 망설이는 카드: 버릇이 걸린 턴, 쓰지 않을 카드 하나를 먼저 집을 듯하다 놓는다. */
export function egoDecoy(hand, plan, active = []) {
  if (!active.length) return null;
  const used = new Set([...plan.covers.map((c) => c.source), ...plan.mods]);
  return hand.find((uid) => !used.has(uid)) ?? null;
}
