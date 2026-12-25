// 에고 전투와 시뮬레이션 공용. 사람은 손패를 놓지 않고 "지시"만 내린다.
// 캐릭터는 매 턴 스스로 계획을 고르지만 상태로 발동하는 버릇(에고)이 있다. 지시는 버릇 한 갈래를 누른다.
// 버릇이 발동하는 바로 그 순간, 신뢰가 낮으면 지시를 거부한다: 무작위 없음, 화면에 보이는 상태만 쓴다.
// 엔진 규칙·저장 스키마는 건드리지 않는다. bots.js의 후보 계획과 점수만 쓴다.

import { shotZone, zoneThreat } from './suggest.js';
import { cardDefOf } from './plan.js';
import { coverCells } from './zones.js';
import { DECK_CONCEPTS } from './deck-concepts.js';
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

/** 패턴을 읽는 사람의 지시(시뮬레이션용): 지금 발동하는 버릇 중 가장 앞선 갈래를 누른다. */
export function readerOrder(state, fighter) {
  const firing = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].when(state)).map((n) => TENDENCIES[n].kind);
  for (const [order, kind] of Object.entries(EGO_ORDERS)) if (kind && firing.includes(kind)) return order;
  return 'free';
}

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

/** 한 턴의 결정. united(합일)면 버릇 없이 최선의 판단을 한다. */
export function egoDecide(state, { fighter = state.player.fighter, order = 'free', trust = 0, united = false } = {},
  all = egoCandidates(state)) {
  if (united) return { plan: best(state, all), refused: null, active: [], held: [] };
  const refused = egoRefusal(state, fighter, order, trust);
  const suppressed = refused ? null : EGO_ORDERS[order];
  const firing = (EGO_PERSONAS[fighter] ?? []).filter((n) => TENDENCIES[n].when(state));
  const calmed = n => TENDENCIES[n].kind === suppressed;
  const active = firing.filter(n => !calmed(n));
  const held = firing.filter(calmed);
  let plans = all;
  let opts = {};
  for (const n of active) {
    const kept = plans.filter(p => TENDENCIES[n].filter(p)
      || ((n === 'showoff' || n === 'homeward') && p.a.followup?.closing));
    if (kept.length) { plans = kept; opts = { ...opts, ...TENDENCIES[n].opts }; }
  }
  return { plan: best(state, plans, opts), refused, active, held };
}

/** 신뢰 변화(0..1). 지시가 통해 잘 싸우면 오르고, 거부하고 맞으면 크게 떨어진다. */
// 버릇을 실제로 눌렀던 턴만 신뢰가 오간다: 아무것도 누르지 않은 지시로 신뢰를 쌓을 수 없다.
export function syncDelta(before, after, { refused, held = [] }) {
  const taken = before.player.hp - after.player.hp;
  const dealt = before.enemy.hp - after.enemy.hp;
  if (refused) return taken > 0 ? -0.15 : 0.05;
  if (!held.length) return 0;
  return dealt >= taken ? 0.2 : taken > 12 ? -0.08 : 0.05;
}
