// 에고 전투와 시뮬레이션 공용. 사람은 손패를 놓지 않고 "지시"만 내린다.
// 캐릭터는 매 턴 스스로 계획을 고르지만 상태로 발동하는 버릇(에고)이 있다. 지시는 버릇 한 갈래를 누른다.
// 버릇이 발동하는 바로 그 순간, 신뢰가 낮으면 지시를 거부한다: 무작위 없음, 화면에 보이는 상태만 쓴다.
// 엔진 규칙·저장 스키마는 건드리지 않는다. bots.js의 후보 계획과 점수만 쓴다.

import { shotZone, zoneThreat } from './suggest.js';
import { cardDefOf } from './plan.js';
import { coverCells } from './zones.js';
import { DECK_CONCEPTS } from './deck-concepts.js';
import { candidatePlans, scorePlan } from './bots.js';
import { forecastVolleyDamage } from './content.js';
import { analysePlan } from './plan.js';

const hpRatio = (state) => state.player.hp / state.player.maxHp;
const wasHit = (state) => !!state.log.at(-1)?.shots?.some((s) => s.endsWith(':hit'));

// 신뢰 규칙의 수치 (모두 가안, scripts/melee-trust-sim.mjs로 맞췄다)
export const TRUST = {
  graze: 2, heavy: 10, // 최선으로 막아도 새는 피해: 2 미만이면 다 막는다, 10 이상이면 크게 맞는다
  follow: .15, entrust: .03, admit: .05, misled: -.2, ignored: -.05,
  own: 1, // 뻔하지 않은 공격에서 전사가 스스로 보는 화살 수
  slack: 8, safeSlack: 1, // 몰아쳐: 가장 안전한 수보다 이만큼까지 더 맞을 각오를 한다
  heed: 5, // 맞는 때의 몰아쳐를 따른 턴의 패링 반격
  wait: 3, // 리브는 세 턴까지 머뭇거리고, 그 뒤로는 겁이 나도 스스로 발을 뗀다
};

// 버릇: when(state)이면 filter를 통과하는 계획만 고른다. kind는 그 버릇을 누르는 지시의 갈래.
export const TENDENCIES = {
  showoff: { kind: 'urge', when: (s) => s.distance === 'close', filter: ({ a }) => a.finisher || a.move },
  berserk: { kind: 'urge', when: (s) => wasHit(s), filter: ({ a }) => a.move || a.finisher, opts: { moveValue: 30 } },
  homeward: { kind: 'urge', when: (s) => s.distance === 'close', filter: ({ a }) => a.finisher || a.move, opts: { finisherValue: 3 } },
  despair: { kind: 'urge', when: (s) => wasHit(s) && hpRatio(s) < 0.5, filter: ({ a }) => a.move || a.finisher, opts: { moveValue: 30 } },
  hesitate: { kind: 'doubt', when: (s) => s.distance !== 'close' && s.turn <= TRUST.wait, filter: ({ a }) => !a.move },
bravado: { kind: 'pride', when: (s) => hpRatio(s) > 0.7, filter: ({ plan }) => plan.covers.length <= 1 },
};

// 인물별 버릇 (가안: 성격 묘사는 작가 확정 전).
export const EGO_PERSONAS = {
  hero: ['showoff', 'berserk', 'bravado'],
  liv: ['hesitate', 'homeward', 'despair'],
};

// 지시 = 누르는 버릇 갈래. free = 맡긴다.
export const EGO_ORDERS = {
  free: [],
  hold: ['urge', 'pride'], // 버텨
  press: ['doubt', 'pride'], // 몰아쳐
};


const reads = new WeakMap();
/** 나만 아는 것: 이 공격을 최선으로 막아도 얼마나 새는가. safe 다 막는다 / graze 한 대는 맞는다 / heavy 크게 맞는다. */
export function readVolley(state) {
  if (reads.has(state)) return reads.get(state);
  let leak = Infinity;
  for (const { a } of egoCandidates(state)) leak = Math.min(leak, forecastVolleyDamage(state, a.shots.slice(0, a.liveCount), a.depth?.shield ?? 0, a.finisher));
  if (!Number.isFinite(leak)) leak = 0;
  const read = { leak, kind: leak < TRUST.graze ? 'safe' : leak < TRUST.heavy ? 'graze' : 'heavy' };
  reads.set(state, read);
  return read;
}
// 정답은 공격과 성향이 함께 정한다 (작가 확정 2026-12-25, docs/melee/TRUST-READING.ko.md)
export const RIGHT_ORDER = {
  hero: { safe: 'free', graze: 'press', heavy: 'hold' },
  liv: { safe: 'press', graze: 'hold', heavy: 'hold' },
};
export const rightOrder = (state, fighter) => RIGHT_ORDER[fighter]?.[readVolley(state).kind] ?? 'free';

/** 지시가 이번 턴에 거부되는가. 화면에 보이는 체력, 맞았는지, 신뢰만 쓴다. */
export function egoRefusal(state, fighter, order, trust = 0) {
  const t = Math.max(0, Math.min(1, trust)), hp = hpRatio(state);
  const firing = kind => (EGO_PERSONAS[fighter] ?? []).find(n => TENDENCIES[n].kind === kind && TENDENCIES[n].when(state));
  // 자존심: 맞고도 멀쩡하면 물러서지 않는다 / 자만: 멀쩡하면 가드를 안 굳힌다 / 두려움: 다친 몸으로는 파고들지 않는다.
  if (order === 'hold') {
    const urge = firing('urge'), pride = firing('pride');
    if (urge && wasHit(state) && hp > 0.5 + 0.45 * t) return { reason: 'pride', tendency: urge };
    if (pride && hp > 0.9 + 0.1 * t) return { reason: 'scorn', tendency: pride };
  }
  if (order === 'press' && EGO_PERSONAS[fighter]?.includes('hesitate') && state.distance !== 'close' && hp < 0.8 - 0.5 * t) return { reason: 'fear', tendency: 'hesitate' };
  return null;
}

// Rank opportunities using only the revealed forecast. Preparation is worth less
// than a live payoff. The combat engine alone awards the actual mark on contact.
export function egoLink(state, a) {
  if (!state.pilot) return null;
  const live = state.intent.shots.slice(0, a.liveCount);
  const exposed = z => live.some(s => !s.ground && (s.red != null ? s.red === z : s.weights[z] > 0));
  const defend = z => live.some(s => !s.ground && s.red == null && s.weights[z] > 0);
  const link = (id, step) => ({ id, step, marker: DECK_CONCEPTS[id].marker });
  if (a.concept.iron && exposed(a.preciseZone)) return link('iron-point', 'release');
  if (a.concept.reapDamage && a.followup?.possible) return link('thorn-reap', 'release');
  if (a.shots.slice(0, a.liveCount).some(s => s.conceptPierce)) return link('hinge-hook', 'release');
  // A lethal counter ends the encounter before preparation or pursuit rewards.
  if (a.counterStop === 'win') return null;
  const marks = state.pilot.conceptMarks ?? {};
  for (const c of a.covers) {
    if (c.kind === 'redPursuit' && marks['red-oath'] && state.distance === 'close' && c.cells.some(defend))
      return link('red-oath', 'release');
  }
  if (a.preciseZone != null && exposed(a.preciseZone) && a.mods.some(m => m.kind === 'ironMark') &&
      marks['iron-point'] !== a.preciseZone) return link('iron-point', 'prepare');
  for (const c of a.covers) {
    if (c.kind === 'redFlank' && !marks['red-oath'] && a.move && a.moveChance > 0 && state.distance !== 'close' && c.cells.some(defend))
      return link('red-oath', 'prepare');
    if (c.kind === 'latchCenter' && !marks['hinge-hook'] && defend(c.zone)) return link('hinge-hook', 'prepare');
    if (c.kind === 'rootCross' && !marks['thorn-reap']) {
      const rows = new Set(live.filter(s => !s.ground && s.red == null && c.cells.includes(shotZone(s))).map(s => Math.floor(shotZone(s) / 3)));
      if (rows.size >= 2) return link('thorn-reap', 'prepare');
    }
  }
  return null;
}

function best(state, plans, opts = {}) {
  let top = null;
  let topScore = -Infinity;
  for (const p of plans) {
    const a = p.a;
    const link = egoLink(state, a);
    // A viable cut takes precedence over a speculative future resource.
    const chain = link?.step === 'release' ? 5 : link ? 2.5 : 0;
    const sc = !state.pilot ? scorePlan(state, a, opts) : scorePlan(state, a, { ...opts, contactCount: a.liveCount }) + chain + (a.interrupt ? 5 : 0)
      + (a.counterStop === 'win' ? 100 : 0) - (a.focus ? 1 : 0);
    if (sc > topScore) { topScore = sc; top = p; }
  }
  return top?.plan ?? { covers: [], mods: [], move: false, finisher: false };
}

/** 공격을 읽는 사람의 지시(시뮬레이션과 튜토리얼). */
export const readerOrder = rightOrder;

// A nine-zone volley otherwise multiplies every hand permutation by 9³.
// For crowded boards keep the best public centres per card, including off-target
// crosses, strengthened extra cells and a marked point at zone zero.
export function egoCandidates(state) {
  // Preserve the original duel planner outside deck expeditions.
  if (!state.pilot) return candidatePlans(state);
  const threat = zoneThreat(state);
  const targets = threat.flatMap((weight, z) => weight ? [z] : []);
  const centres = new Map();
  if (targets.length > 3) {
    const red = new Set(state.intent.shots.map(s => s.red).filter(z => z != null));
    const covers = state.hand.filter(uid => cardDefOf(state, uid).role === 'cover');
    for (const uid of covers) {
      const def = cardDefOf(state, uid);
      const ranked = threat.map((weight, z) => {
        const guard = coverCells(def, z).reduce((n, cell) => n + threat[cell], 0);
        const point = def.precise && weight ? Number(state.pilot?.conceptMarks?.['iron-point'] === z) : 0;
        const priority = def.precise && red.has(z) ? 10 : 0;
        return { z, score: guard + weight * 0.1 + priority + point };
      }).sort((a, b) => b.score - a.score);
      centres.set(uid, ranked.slice(0, covers.length > 3 ? 2 : 3).map(c => c.z));
    }
  }
  return candidatePlans(state, { allowFocus: true, centres });
}

// 신뢰는 한 원정 동안 이어진다 (작가 결정 2026-12-25). 합일은 그 전투에서 끝나고, 다음 전투는 60%에서 다시 맞춰 간다:
// 100%를 그대로 넘기면 뒤쪽 전투가 모두 합일로 시작한다 (scripts/melee-trust-sim.mjs). 수치는 가안이다.
export const AFTER_UNION = 0.6;
export const KEPT_AFTER_CLEAR = 0.3;
export const validTrust = t => (Number.isFinite(t) && t > 0 && t < 1 ? Math.round(t * 100) / 100 : undefined);
export const carryTrust = (sync, united) => (united || sync >= 1 ? AFTER_UNION : Math.max(0, Math.round(sync * 100) / 100));
/** 완주한 뒤 다음 원정으로 가져가는 몫: 마지막 신뢰의 절반, 많아야 30%. */
export const trustAfterClear = trust => Math.min(KEPT_AFTER_CLEAR, Math.round((trust ?? 0) * 50) / 100);

export function nextSync(sync, delta) {
  return Math.max(0, Math.min(1, Math.round((sync + delta) * 100) / 100));
}

/** 전사가 아는 만큼의 공격. 뻔한 공격은 다 보이고, 아니면 첫 발만 본다. 따른 지시는 신뢰만큼 더 들려준다. */
export function egoSight(state, { followed = false, trust = 0 } = {}) {
  const n = state.intent.shots.length;
  if (readVolley(state).kind === 'safe') return n;
  // 따르면 신뢰가 0이어도 한 발은 더 들린다
  return Math.min(n, TRUST.own + (followed ? 1 + Math.floor(trust * Math.max(0, n - TRUST.own - 1) + .5) : 0));
}
const lastWound = state => { const hit = state.log.at(-1)?.shots?.find(s => s.endsWith(':hit')); return hit ? Number.parseInt(hit, 10) : 4; };
/** 못 본 화살은 지난번 맞은 자리(없으면 가슴)로 올 거라 짐작한다. */
export function egoBelief(state, sight) {
  const { shots } = state.intent;
  if (sight >= shots.length) return state;
  const zone = lastWound(state);
  return { ...state, intent: { ...state.intent, shots: [...shots.slice(0, sight), { weights: { [zone]: 1 }, profile: 'rush', red: null }] } };
}
const hurtOf = (state, a) => forecastVolleyDamage(state, a.shots.slice(0, a.liveCount), a.depth?.shield ?? 0, a.finisher);

/** 한 턴의 결정. united(합일)면 버릇 없이 다 보고 최선의 판단을 한다. */
export function egoDecide(state, { fighter = state.player.fighter, order = 'free', trust = 0, united = false } = {}, only = plans => plans) {
  if (united) return { plan: best(state, only(egoCandidates(state))), refused: null, active: [], held: [], right: null };
  const refused = egoRefusal(state, fighter, order, trust);
  const followed = order !== 'free' && !refused;
  const calms = followed ? EGO_ORDERS[order] : [];
  const right = rightOrder(state, fighter);
  // 맡기는 게 맞는 턴에 맡기면 제 실력대로 싸운다
  const firing = order === 'free' && right === 'free' ? [] : (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].when(state));
  const active = firing.filter(n => !calms.includes(TENDENCIES[n].kind)), held = firing.filter(n => calms.includes(TENDENCIES[n].kind));
  const sight = egoSight(state, { followed, trust }), belief = egoBelief(state, sight);
  // 짐작으로 고른 수도 실제로 낼 수 있어야 한다
  let plans = egoCandidates(belief).filter(p => belief === state || analysePlan(state, p.plan).valid);
  if (!plans.length) plans = egoCandidates(state);
  plans = only(plans);
  let opts = {};
  for (const n of active) {
    const kept = plans.filter(p => TENDENCIES[n].filter(p)
      || ((n === 'showoff' || n === 'homeward') && p.a.followup?.closing));
    if (kept.length) { plans = kept; opts = { ...opts, ...TENDENCIES[n].opts }; }
  }
  if (followed && order === 'hold') {
    // 버텨: 치고 나가지 않는다. 아는 만큼 막고, 남는 손도 몸을 가리는 데 쓴다
    const still = plans.filter(p => !p.a.move && !p.a.finisher && !p.plan.followup);
    if (still.length) plans = still;
    const cells = p => new Set(p.a.covers.flatMap(c => c.cells)).size;
    const least = Math.min(...plans.map(p => hurtOf(belief, p.a)));
    plans = plans.filter(p => hurtOf(belief, p.a) <= least + 1);
    { const most = Math.max(...plans.map(cells)); plans = plans.filter(p => cells(p) === most); }
  }
  if (followed && order === 'press') {
    // 몰아쳐: 조금 맞더라도 가장 크게 치는 수. 다 막을 수 있을 때는 맞지 않는 선에서 친다
    const least = Math.min(...plans.map(p => hurtOf(belief, p.a)));
    const slack = readVolley(state).kind === 'safe' ? TRUST.safeSlack : TRUST.slack;
    plans = plans.filter(p => hurtOf(belief, p.a) <= least + slack);
    const blow = p => scorePlan(belief, p.a, { risk: 0, contactCount: p.a.liveCount, finisherValue: 1.3 });
    const most = Math.max(...plans.map(blow));
    plans = plans.filter(p => blow(p) >= most - 2);
  }
  const plan = best(belief, plans, opts);
  // 믿고 내지른 칼은 더 무겁다: 맞는 때의 ‘몰아쳐’를 따르면 이번 턴 패링 반격이 세진다
  const heed = followed && order === 'press' && right === 'press' ? TRUST.heed : 0;
  return { plan: heed ? { ...plan, heed } : plan, refused, active, held, right, order, fighter, sight, total: state.intent.shots.length };
}

/** 신뢰 변화(0..1). 누가 옳았는지로 움직인다. */
export function syncDelta(before, after, { refused, right, order = 'free' }) {
  if (!right) return 0;
  const hurt = after.stats.damageTaken > before.stats.damageTaken; // 피로나 카드 값으로 잃은 체력은 세지 않는다
  if (order === right) return refused ? (hurt ? TRUST.admit : 0) : order === 'free' ? TRUST.entrust : TRUST.follow;
  return refused ? TRUST.ignored : hurt ? TRUST.misled : 0;
}
