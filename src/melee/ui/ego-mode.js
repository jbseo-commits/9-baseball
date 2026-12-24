// 에고 전투. 지시 후보와 대사는 인물별로 구분한다.
import { EGO_ORDERS, EGO_PERSONAS, TENDENCIES, nextSync, syncDelta } from '../engine/ego.js';

export function egoModeOn(search = '') {
  return new URLSearchParams(search).get('ego') === '1';
}

export const ORDER_LABEL = { free: '맡긴다', hold: '버텨', press: '몰아쳐', guard: '굳혀' };
export const ORDER_HINT = { free: '버릇대로', hold: '무리하지 마', press: '앞으로 나가', guard: '더 막아' };
export const TENDENCY_LABEL = { showoff: '과시', berserk: '격분', despair: '자포자기', hesitate: '머뭇거림', bravado: '자만', homeward: '조급' };
// 버릇이 손패를 어떻게 바꾸는지 한 줄로: "왜 한 장만/아무것도 안 내나"가 고장 아닌 성격으로 읽히게.
export const TENDENCY_DOES = {
  showoff: '붙으면 마무리만 노린다', berserk: '맞으면 돌진한다', despair: '반피에 맞으면 돌진한다',
  hesitate: '먼 거리에서 발을 안 뗀다', bravado: '멀쩡하면 가드 한 장만', homeward: '붙으면 서둘러 끝낸다',
};
export const REFUSAL_LABEL = { pride: '자존심', fear: '두려움', scorn: '오만' };
const ORDER_DOES = { hold: '무리한 돌진과 성급한 마무리를 참게 합니다', guard: '방어 카드를 더 쓰게 합니다', press: '앞으로 나가게 합니다. 전진하려면 여전히 패링해야 합니다' };
/** 지시 하나가 그 인물의 어떤 버릇을 말리는지. */
export function orderHelp(fighter, key) {
  const habits = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].kind === EGO_ORDERS[key]);
  return `${ORDER_DOES[key]}. 말리는 버릇: ${habits.map((n) => `${TENDENCY_LABEL[n]}(${TENDENCY_DOES[n]})`).join(', ')}`;
}
const ORDER_REASON = { hold: 'pride', guard: 'scorn', press: 'fear' };
export function orderRefusals(fighter, sync) {
  return egoOrdersFor(fighter).filter((key) => ORDER_REASON[key]).map((key) => `‘${ORDER_LABEL[key]}’는 ${refusalRule(ORDER_REASON[key], sync).replace(/듣는다$/, '듣습니다')}.`);
}

/** 거절한 이유와, 언제 다시 들어 주는지. engine/ego.js egoRefusal의 문턱을 그대로 말로 옮긴다. */
export function refusalRule(reason, sync = 0) {
  if (reason === 'scorn') return `체력 ${Math.round((0.9 + 0.1 * sync) * 100)}% 이하면 듣는다`;
  if (reason === 'pride') return `맞은 직후엔 체력 ${Math.round((0.5 + 0.45 * sync) * 100)}% 이하여야 듣는다`;
  if (reason === 'fear') return `체력 ${Math.round((0.8 - 0.5 * sync) * 100)}% 이상이면 듣는다`;
  return '';
}

/** 이번 턴에 일치율이 왜 움직였는지. engine/ego.js syncDelta와 같은 갈래다. */
export function syncReason(decision, before, after) {
  if (!decision.refused && !decision.held?.length) return null;
  const taken = before.player.hp - after.player.hp, dealt = before.enemy.hp - after.enemy.hp;
  if (decision.refused) return taken > 0 ? '거절하고 다침' : '거절했지만 안 다침';
  return dealt >= taken ? '말을 듣고 잘 싸움' : taken > 12 ? '말을 듣고 크게 다침' : '말을 들음';
}

/** 진 전투에서 지시로 바꿀 수 있었던 것. 가장 오래 놔둔 버릇 하나만 짚는다. */
export function orderAdvice(history, fighter) {
  const loose = {}, refused = {};
  for (const { active, refusal } of history) {
    for (const key of active) loose[key] = (loose[key] ?? 0) + 1;
    if (refusal) refused[refusal.reason] = (refused[refusal.reason] ?? 0) + 1;
  }
  const [habit, turns] = Object.entries(loose).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!habit) return null;
  const order = egoOrdersFor(fighter).find((key) => EGO_ORDERS[key] === TENDENCIES[habit].kind);
  if (!order) return null;
  const [reason] = Object.entries(refused).sort((a, b) => b[1] - a[1])[0] ?? [];
  return { habit: TENDENCY_LABEL[habit], does: TENDENCY_DOES[habit], turns, order: ORDER_LABEL[order], rule: reason ? refusalRule(reason) : null };
}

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
  const next = nextSync(sync, delta);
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

// 말풍선 대사 (작가 승인 2026-12-19, docs/melee/EGO-LINES-CANDIDATES.ko.md의 ★안). 같은 대사는 전투당 한 번.
export const EGO_LINES = {
  hero: {
    pride: '맞고 물러서는 법은, 이 손이 모른다.',
    scorn: '한 장이면 충분하다.',
    slap: '손 치워.',
    obey: '…좋다. 네 말대로 하지.',
    fall: '다음에는 다르게.',
    unite: '이제야 이 손이 내 것 같다.',
  },
  liv: {
    fear: '지금 들어가면… 못 돌아와.',
    slap: '잠깐만!',
    hesitate: '기다리는 건 익숙해.',
    homeward: '빨리 끝내고 돌아가야 해.',
    obey: '응. 믿어볼게.',
    fall: '…그래서 싫다고 했잖아.',
    unite: '혼자 기다리지 않아도 되는구나.',
  },
};

/** 이번에 말할 대사. 없거나 이미 이 전투에서 했으면 null. said는 전투마다 새로 만든다. */
export function egoLine(fighter, key, said) {
  const text = EGO_LINES[fighter]?.[key];
  if (!text || said.has(key)) return null;
  said.add(key);
  return text;
}

/** 결정 순간 말할 대사 키: 따름 > 버릇 조짐. 거부는 커서가 지시를 쳐낼 때 따로 말한다. */
export function egoSpeechKey(decision) {
  if (decision.refused) return null;
  if (decision.held?.length) return 'obey';
  return decision.active?.[0] ?? null;
}
