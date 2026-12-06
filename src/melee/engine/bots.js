// Test/simulation bots. They choose among legal plans with public information only (intent weights and
// the red target), never the hidden draw. Used by tests and scripts/melee-sim.mjs, not by the game UI.

import { CARD_DEFS, hitDamage } from './content.js';
import { defOf } from './enemies.js';
import { PRECISE_SOURCE, analysePlan, finisherOption, moveOption } from './plan.js';

function subsets(list) {
  const out = [[]];
  for (const x of list) for (const s of out.slice()) out.push([...s, x]);
  return out;
}

function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p]));
}

/** Every legal plan worth considering: cover centres limited to zones that touch this turn's candidates. */
export function candidatePlans(state, { allowPrecise = true, allowCards = true, allowMove = true, allowFinisher = true } = {}) {
  const candidates = new Set(state.intent.shots.flatMap((s) => Object.keys(s.weights).map(Number)));
  const zones = [...candidates];
  const coverSources = [
    ...(allowPrecise ? [PRECISE_SOURCE] : []),
    ...(allowCards ? state.hand.filter((u) => CARD_DEFS[state.cards[u].kind].role === 'cover') : []),
  ];
  const modSources = allowCards ? state.hand.filter((u) => CARD_DEFS[state.cards[u].kind].role === 'mod') : [];
  const moveOk = allowMove && moveOption(state).allowed;
  const finOk = allowFinisher && finisherOption(state).allowed;
  // expedition ground attacks: the evade card (never with a move or the finisher)
  const evadeOk = allowCards && !!state.encounter && state.intent.shots.some((s) => s.ground);
  const plans = [];
  for (const srcs of subsets(coverSources)) {
    if (srcs.length > 3) continue;
    for (const order of permutations(srcs)) {
      if (order.length && order.includes(PRECISE_SOURCE) && order[0] !== PRECISE_SOURCE) continue;
      const assign = (i, acc) => {
        if (i === order.length) {
          for (const mods of subsets(modSources)) {
            for (const [move, finisher] of [[false, false], ...(moveOk ? [[true, false]] : []), ...(finOk ? [[false, true]] : [])]) {
              const plan = { covers: acc.slice(), mods, move, finisher };
              const a = analysePlan(state, plan);
              if (a.valid) plans.push({ plan, a });
              if (evadeOk && !move && !finisher) {
                const dodge = { ...plan, evade: true };
                const b = analysePlan(state, dodge);
                if (b.valid) plans.push({ plan: dodge, a: b });
              }
            }
          }
          return;
        }
        for (const z of zones) assign(i + 1, [...acc, { source: order[i], zone: z }]);
      };
      assign(0, []);
    }
  }
  return plans;
}

// What one step closer is worth to a sensible player: bigger counters next turns, the finisher at close.
const MOVE_VALUE = { far: 14, mid: 18, close: 10 };

/** Expected-value score from public odds. */
export function scorePlan(state, a, { risk = 1, moveValue = MOVE_VALUE, finisherValue = 1 } = {}) {
  const d = state.distance;
  const def = defOf(state);
  let ev = 0;
  let survive = 1;
  for (let j = 0; j < a.shots.length; j++) {
    const o = a.shots[j];
    const shot = state.intent.shots[j];
    // a ground attack hits as hard as a red one (battle.js) and only the evade card avoids it; an evade at close cuts back
    const dmg = hitDamage(d, o.red || o.ground, state.enemy.aim, def);
    const counter = (o.red ? def.redCounter : def.counter)[d] + a.counterBonus;
    const avoided = o.ground ? (o.evade ?? 0) : o.guard;
    ev += o.parry * counter - risk * (1 - avoided) * dmg;
    if (a.preciseZone != null && !o.red) ev += (shot.weights[a.preciseZone] ?? 0) * a.preciseBonus;
    survive *= 1 - o.parry;
  }
  // the evade itself: a cut back at close (once a turn), otherwise a step in (battle.js)
  if (a.evade) ev += d === 'close' ? def.counter.close : (typeof moveValue === 'number' ? moveValue : moveValue[d] ?? 0);
  const anyParry = 1 - survive;
  if (a.move) ev += anyParry * (typeof moveValue === 'number' ? moveValue : moveValue[d] ?? 0);
  if (a.finisher) ev += anyParry * (def.finisherDamage - def.counter[d]) * finisherValue;
  return ev;
}

export const STRATEGIES = {
  // Best expected trade each turn.
  greedy: (state) => best(state, candidatePlans(state), {}),
  // Cover as much as possible, never move: "전부 가리고 기다리기".
  turtle: (state) => best(state, candidatePlans(state, { allowMove: false, allowFinisher: false }), { risk: 4, moveValue: 0 }),
  // Always reserve the move (or finisher at close), then the best cover with what is left: "매턴 돌파".
  rush: (state) => {
    const all = candidatePlans(state);
    const forced = all.filter(({ a }) => a.move || a.finisher);
    return best(state, forced.length ? forced : all, { moveValue: 30 });
  },
  // Precise catch only (+ move): "정밀만 고르기".
  precise: (state) => best(state, candidatePlans(state, { allowCards: false }), {}),
  // Wide guards and CONNECT only, no precise: "넓은 가드+CONNECT만".
  wide: (state) => best(state, candidatePlans(state, { allowPrecise: false }), {}),
};

function best(state, plans, opts) {
  let top = null;
  let topScore = -Infinity;
  for (const p of plans) {
    const sc = scorePlan(state, p.a, opts);
    if (sc > topScore) { topScore = sc; top = p; }
  }
  return top?.plan ?? { covers: [], mods: [], move: false, finisher: false };
}
