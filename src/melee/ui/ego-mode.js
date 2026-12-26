// 에고 전투. 지시 후보와 대사는 인물별로 구분한다.
import { EGO_ORDERS, EGO_PERSONAS, RIGHT_ORDER, TENDENCIES, nextSync, readVolley, syncDelta } from '../engine/ego.js';

export function egoModeOn(search = '') {
  return new URLSearchParams(search).get('ego') === '1';
}

// 지시는 이름이 아니라 내가 머릿속에서 외치는 말이다 (작가 확정 2026-12-25).
// 리브에게 치라는 말은 "다 막을 수 있을 때"가 정답이라 "맞더라도"가 어긋난다. 안심시키는 말로 바꿨다 (가안).
const SAY = { free: '네가 정해.', hold: '몸부터 지켜!', press: '맞더라도 쳐!' }, SAY_LIV = { ...SAY, press: '괜찮아, 쳐!' };
export const orderSay = (key, fighter) => (fighter === 'liv' ? SAY_LIV : SAY)[key];
export const orderLabel = (key, fighter) => orderSay(key, fighter)?.slice(0, -1);
export const ORDER_HINT = { free: '첫 발만 본다', hold: '공격은 안 한다', press: '더 맞을 수 있다' };
/** 나만 보는 것: 이 공격을 다 막아도 얼마나 맞는가. 전사는 모른다. */
export const VOLLEY_LABEL = { safe: '다 막을 수 있다', graze: '한 대는 맞는다', heavy: '크게 맞는다' };
export function volleyReading(state) {
  const { kind, leak } = readVolley(state);
  return { kind, head: VOLLEY_LABEL[kind], sub: kind === 'safe' ? null : `다 막아도 −${Math.max(1, Math.round(leak))}` };
}
export const TENDENCY_LABEL = { showoff: '과시', berserk: '격분', despair: '자포자기', hesitate: '머뭇거림', bravado: '자만', homeward: '조급' };
// 버릇이 손패를 어떻게 바꾸는지 한 줄로: "왜 한 장만/아무것도 안 내나"가 고장 아닌 성격으로 읽히게.
export const TENDENCY_DOES = {
  showoff: '붙으면 마무리만 노린다', berserk: '맞으면 돌진한다', despair: '반피에 맞으면 돌진한다',
  hesitate: '먼 거리에서 발을 안 뗀다', bravado: '멀쩡하면 가드 한 장만', homeward: '붙으면 서둘러 끝낸다',
};
export const REFUSAL_LABEL = { pride: '자존심', fear: '두려움', scorn: '오만' };
// 성향: 같은 공격도 사람에 따라 맞는 말이 다르다 (docs/melee/TRUST-READING.ko.md의 표)
export const TEMPER = {
  hero: { safe: '뻔한 공격은 알아서 한다. 말하면 깔본다고 여긴다', graze: '한 대쯤 맞고 더 크게 친다', heavy: '이때는 붙잡아 줘야 한다. 멀쩡하면 안 듣는다' },
  liv: { safe: '안전하다고 말해 줘야 발을 뗀다', graze: '한 대에도 멈춘다. 먼저 막게 한다', heavy: '곁에 있다고 말해 줘야 버틴다' },
};
export const orderGuide = fighter => ['safe', 'graze', 'heavy'].map(kind => ({
  kind, volley: VOLLEY_LABEL[kind], order: orderLabel(RIGHT_ORDER[fighter]?.[kind] ?? 'free', fighter), why: TEMPER[fighter]?.[kind] ?? '' }));
const ORDER_DOES = { free: '전사가 스스로 고릅니다. 뻔하지 않은 공격은 첫 발만 보고 나머지는 짐작합니다', hold: '치고 나가지 않고 막기만 합니다', press: '조금 맞더라도 크게 칩니다. 때가 맞으면 이번 턴 반격이 +5 세집니다' };
export const orderHelp = key => ORDER_DOES[key];
const REFUSES = { hero: [['hold', 'scorn'], ['hold', 'pride']], liv: [['press', 'fear'], ['hold', 'pride']] };
export function orderRefusals(fighter, sync) {
  return (REFUSES[fighter] ?? []).map(([key, reason]) => `‘${orderLabel(key, fighter)}’는 ${refusalRule(reason, sync).replace(/듣는다$/, '듣습니다')}.`);
}

/** 거절한 이유와, 언제 다시 들어 주는지. engine/ego.js egoRefusal의 문턱을 그대로 말로 옮긴다. */
export function refusalRule(reason, sync = 0) {
  if (reason === 'scorn') return `체력 ${Math.round((0.9 + 0.1 * sync) * 100)}% 이하면 듣는다`;
  if (reason === 'pride') return `맞은 직후엔 체력 ${Math.round((0.5 + 0.45 * sync) * 100)}% 이하여야 듣는다`;
  if (reason === 'fear') return `체력 ${Math.round((0.8 - 0.5 * sync) * 100)}% 이상이면 듣는다`;
  return '';
}

const wounded = (before, after) => after.stats.damageTaken > before.stats.damageTaken;
/** 이번 턴에 신뢰가 왜 움직였는지. engine/ego.js syncDelta와 같은 갈래다. */
export function syncReason({ refused, right, order }, before, after) {
  if (!right) return null;
  const hurt = wounded(before, after);
  if (order === right) return refused ? (hurt ? '네 말이 맞았다' : '맞는 말이었지만 무사히 넘겼다') : order === 'free' ? '맡기길 잘했다' : '때를 맞춘 말';
  if (refused) return '전사의 판단이 나았다';
  return hurt ? (order === 'free' ? '혼자 두었다가 다쳤다' : '엇나간 말에 다쳤다') : '때가 아니었지만 무사했다';
}
/** 턴이 끝난 뒤 정답을 풀어 준다: 어떤 공격이었고 무슨 말이 맞았나. */
export const fitReport = ({ right }, before) => right && `${VOLLEY_LABEL[readVolley(before).kind]} · 맞는 말은 ‘${orderLabel(right, before.player.fighter)}’`;

/** 진 전투에서 가장 자주 놓친 공격 하나와, 그때 맞는 지시. */
export function orderAdvice(history, fighter) {
  const missed = {}, refused = {};
  for (const { kind, right, order, refusal } of history) {
    if (right && order !== right) missed[kind] = (missed[kind] ?? 0) + 1;
    if (refusal) refused[refusal.reason] = (refused[refusal.reason] ?? 0) + 1;
  }
  const [kind, turns] = Object.entries(missed).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!kind) return null;
  const order = RIGHT_ORDER[fighter]?.[kind];
  const [reason] = Object.entries(refused).sort((a, b) => b[1] - a[1])[0] ?? [];
  return { habit: VOLLEY_LABEL[kind], does: TEMPER[fighter][kind], turns, order: orderLabel(order, fighter), rule: reason && order !== 'free' ? refusalRule(reason) : null };
}

export const EGO_ORDER_KEYS = ['hold', 'press', 'free']; // 막기, 치기, 맡기기

/** 두 사람 모두 같은 세 지시를 쓴다. 무엇이 맞는지는 공격과 성향이 정한다. */
export const egoOrdersFor = fighter => (EGO_PERSONAS[fighter] ? EGO_ORDER_KEYS : ['free']);
/** 예전 기록의 ‘굳혀’는 막기로 읽는다. */
export const knownOrder = key => (key === 'guard' ? 'hold' : EGO_ORDERS[key] ? key : 'free');

/** 지금 상태에서 발동할 버릇들 (결정 전 조짐). */
export function egoStirring(state) {
  return (EGO_PERSONAS[state.player.fighter] ?? []).filter((n) => TENDENCIES[n].when(state));
}

/** 이번 턴에 전사가 알고 있는 화살. */
export const sightLine = ({ sight, total, order, refused }) => sight >= total ? '화살을 다 본다'
  : order !== 'free' && !refused ? `화살 ${total}발 중 ${sight}발을 들었다` : `${sight}발만 보고 나머지는 짐작한다`;
/** 결정 직후 화면에 띄울 한 줄: 거부, 따름, 스스로. */
export function egoNoteFor(decision, order, sync = 0) {
  if (!decision.right) return null; // 합일
  if (decision.refused) return { tone: 'refuse', head: `거부 · ${REFUSAL_LABEL[decision.refused.reason]}`, sub: refusalRule(decision.refused.reason, sync) };
  if (order !== 'free') return { tone: 'obey', head: `따름 · ${orderLabel(order, decision.fighter)}`, sub: sightLine(decision) };
  const habit = decision.active[0];
  return { tone: 'tell', head: habit ? `버릇 · ${TENDENCY_LABEL[habit]}` : '스스로 싸운다', sub: sightLine(decision) };
}

/** 한 턴이 끝난 뒤 신뢰. 1에 닿으면 합일: 그 전투가 끝날 때까지 버릇 없이 싸운다. */
export function egoAfterTurn(sync, before, after, decision) {
  const delta = syncDelta(before, after, decision);
  const next = nextSync(sync, delta);
  return { sync: next, delta, united: next >= 1 };
}

/** 공격을 읽고 지시를 고를 틈. 턴마다 길이가 같다: 어려운 턴만 길면 답을 알려 주는 셈이다. 아무 지시나 누르면 바로 싸운다. */
export const egoBeat = 2600;
/** 1장의 둘째 합: 바뀐 화살을 읽고, 말을 바꿀지 정할 틈. 누르면 바로 싸운다. */
export const LESSON_BEAT = 9000;
export const EGO_GO = 260;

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
    // 신뢰 규칙(2026-12-25)의 새 대사. 첫 줄은 작가가 확정한 표에서, 둘째 줄은 가안
    admit: '…네 말이 맞았군.',
    better: '내 판단이 나았어.',
  },
  liv: {
    fear: '지금 들어가면… 못 돌아와.',
    slap: '잠깐만!',
    hesitate: '기다리는 건 익숙해.',
    homeward: '빨리 끝내고 돌아가야 해.',
    obey: '응. 믿어볼게.',
    fall: '…그래서 싫다고 했잖아.',
    unite: '혼자 기다리지 않아도 되는구나.',
    admit: '네 말이 맞았어. …다음엔 들을게.',
    better: '이번엔 내가 잘 봤지?',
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
  if (decision.right && decision.order !== 'free') return 'obey';
  return decision.active?.[0] ?? null;
}
