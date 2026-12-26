// Test/simulation bots. They choose among legal plans with public information only (intent weights and
// the red target), never the hidden draw. Shared with the optional Ego planner.

import { armored, ARCHER, TUNING, CARD_DEFS, forecastVolleyDamage, parryDamage } from './content.js';
import { approachSkill, closeMastery, availableMastery, masteryDamage } from './tech-combat.js';
import { ZONE_IDS, coverCells } from './zones.js';
import { followupOption } from './followups.js';
import { analysePlan, cardDefOf, evadeOption, finisherOption, moveOption } from './plan.js';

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
export function candidatePlans(state, { allowPrecise = true, allowCards = true, allowMove = true, allowFinisher = true, allowFocus = false, centres } = {}) {
  const candidates = new Set(state.intent.shots.filter((shot) => !shot.ground).flatMap((shot) => Object.keys(shot.weights).map(Number)));
  const zones = [...candidates];
  const precise = new Set(state.hand.filter((u) => cardDefOf(state, u).precise));
  const coverSources = state.hand.filter((u) => cardDefOf(state, u).role === 'cover' && (precise.has(u) ? allowPrecise : allowCards));
  const modSources = allowCards ? state.hand.filter((u) => cardDefOf(state, u).role === 'mod') : [];
  const moveOk = allowMove && moveOption(state).allowed;
  const finOk = allowFinisher && finisherOption(state).allowed;
  const actions = [
    {},
    ...(moveOk ? [{ move: true }] : []),
    ...(finOk ? [{ finisher: true }] : []),
    ...(evadeOption(state) ? [{ evade: true }] : []),
  ];
  if (allowCards && state.pilot) {
    for (const uid of state.pilot.technique ? [...state.hand, state.pilot.technique] : state.hand) {
      const def = cardDefOf(state, uid);
      if (def.role !== 'followup' || followupOption(state, def.kind)) continue;
      actions.push({ followup: uid });
      if (availableMastery(state, def.kind)) actions.push({ followup: uid, mastery: true });
    }
  }
  // Two different limbs can meet on an empty centre. Keep caller-supplied
  // limits for large volleys. Whirling guards earn a stack per contact
  // even before Liv learns a mastery.
  const sweep = state.pilot?.exchange && state.distance === 'close' && availableMastery(state, 'hookReap');
  const aims = new Map(coverSources.map(uid => {
    const def = cardDefOf(state, uid);
    const extra = (sweep || def.stackOnCover) && def.shape === 'cross' && !centres?.has(uid) ? ZONE_IDS.filter(z =>
      !candidates.has(z) && coverCells(def, z).filter(cell => candidates.has(cell)).length >= 2) : [];
    return [uid, centres?.get(uid) ?? (extra.length ? [...zones, ...extra] : zones)];
  }));
  const plans = [];
  for (const srcs of subsets(coverSources)) {
    if (srcs.length > 3 || srcs.filter((u) => precise.has(u)).length > 1) continue;
    for (const order of permutations(srcs)) {
      if (order.slice(1).some((u) => precise.has(u))) continue;
      const assign = (i, acc) => {
        if (i === order.length) {
          for (const mods of subsets(modSources)) {
            for (const action of actions) {
              const plan = { covers: acc.slice(), mods, move: false, finisher: false, ...action };
              const a = analysePlan(state, plan);
              if (a.valid) plans.push({ plan, a });
              // A row that was unaffordable before spending Sera's reserve
              // may now fit. Consider it even if the base plan was invalid.
              if (allowFocus && state.pilot?.charge === 2 && acc.length) {
                const enhanced = { ...plan, focus: true };
                const charged = analysePlan(state, enhanced);
                if (charged.valid) plans.push({ plan: enhanced, a: charged });
              }
            }
          }
          return;
        }
        for (const z of aims.get(order[i])) assign(i + 1, [...acc, { source: order[i], zone: z }]);
      };
      assign(0, []);
    }
  }
  return plans;
}

// What one step closer is worth to a sensible player: bigger counters next turns, the finisher at close.
const MOVE_VALUE = { far: 14, mid: 18, close: 10 };

/** Expected-value score from public odds. */
export function scorePlan(state, a, { risk = 1, moveValue = MOVE_VALUE, finisherValue = 1, contactCount = (state.pilot && a.liveCount) ?? (a.interrupt ? 1 : a.shots.length) } = {}) {
  const d = state.distance;
  // The gate duel uses its original lesson weights. A deck expedition
  // values only the contacts that can still arrive after its first parry.
  const flash = a.finisher && state.pilot;
  let ev = -risk * forecastVolleyDamage(state, a.shots.slice(0, contactCount), a.depth?.shield ?? 0, flash);
  let survive = 1;
  let evaded = false;
  const advance = typeof moveValue === 'number' ? moveValue : moveValue[d] ?? 0;
  for (let j = 0; j < contactCount; j++) {
    const o = a.shots[j];
    const shot = state.intent.shots[j];
    const live = flash && TUNING.finisherCancelsVolley ? survive : 1;
    if (o.ground) {
      if (o.evade && !evaded) {
        ev += live * (d === 'close' ? armored(state, ARCHER.counter.close) : advance);
        evaded = true;
      }
      continue;
    }
    const counter = parryDamage(state, a, { red: o.red, split:o.split });
    const exact = a.preciseZone == null ? 0 : o.red ? o.parry : shot.weights[a.preciseZone] ?? 0;
    const dealt = o.parry * counter + exact * (parryDamage(state, a, { red:o.red, split:o.split, precise:true }) - counter);
    ev += live * dealt;
    if (flash) {
      const finish = o.parry * parryDamage(state, a, { finisher:true }) + exact * a.preciseBonus;
      ev += survive * (finish - dealt) * finisherValue;
    }
    survive *= 1 - o.parry;
  }
  if (a.followup?.possible) {
    ev += a.followup.def.damage ? armored(state, a.followup.def.damage + a.concept.reapDamage) * 0.7
      + (a.followup.kind === 'scarfBreak' ? advance : 0) : ({
      shieldRush: advance * 0.8, shieldHold: 4, shadowStep: 3, haftBrace: 4, hookBind: 4,
    }[a.followup.kind] ?? 0);
    if (a.followup.mastery) {
      const extra = masteryDamage(a.followup.mastery);
      ev += 3 + extra * 0.45;
      if (closeMastery(state, a.followup)) {
        // Credit a clean route to the echo without treating a speculative
        // parry as a hit. A flash still cancels otherwise dangerous shots.
        const safe = a.shots.slice(0, contactCount).every(o => (o.ground ? o.evade : o.guard) >= .999);
        if (safe) ev += (1 - survive) * ((a.followup.def.damage + a.concept.reapDamage) * .30 + extra * .55);
      }
    }
  }
  if (a.finisher && !flash) ev += (1 - survive) * (ARCHER.finisherDamage - ARCHER.counter[d]) * finisherValue;
  if (a.depth) ev += depthValue(state, a, contactCount, risk);
  if (a.move) ev += a.moveChance * (advance + (advance > 0 && approachSkill(state) ? 7 : 0));
  return ev;
}

// 덱빌딩 깊이 (가안): rough worth of next turn's resources, so simulations play the new cards instead of ignoring them.
const DEPTH_WORTH = { card: 3, energy: 2.5, stack: 2, exhaust: 1.5 };

function depthValue(state, a, contactCount, risk) {
  const depth = a.depth;
  const hits = a.shots.slice(0, contactCount).reduce((n, o) => n + 1 - (o.ground ? o.evade : o.guard), 0);
  const payoff = state.pilot?.stacks != null && Object.values(state.cards).some(({ kind }) => CARD_DEFS[kind]?.spend);
  const stack = payoff ? DEPTH_WORTH.stack : 0;
  const parries = a.shots.slice(0, contactCount).reduce((n, o) => n + o.parry, 0);
  const guards = a.shots.slice(0, contactCount).reduce((n, o) => n + (o.ground ? 0 : o.guard - o.parry), 0);
  let ev = depth.strikeCards.length ? armored(state, depth.strike + depth.woundStrike * hits + depth.blockStrike * (parries + guards)) * (1 + depth.echo) : 0;
  ev += depth.strikeNext && Object.values(state.cards).some(({ kind }) => CARD_DEFS[kind]?.strike) ? depth.strikeNext * .5 : 0;
  ev -= risk * depth.hpCost;
  ev += DEPTH_WORTH.card * depth.draw + DEPTH_WORTH.energy * (depth.energy + Math.min(depth.woundEnergy, hits));
  ev += stack * (depth.gain.flat + depth.gain.parry * parries + depth.gain.guard * guards + depth.gain.hit * hits);
  const shots = a.shots.slice(0, contactCount);
  if (depth.catches.length) shots.forEach((o, j) => {
    if (o.ground) return;
    const share = (cells) => (o.red ? Number(cells.includes(o.target))
      : cells.reduce((n, z) => n + (state.intent.shots[j].weights[z] ?? 0), 0));
    for (const { cells, stack: n } of depth.catches) ev += stack * n * share(cells);
  });
  for (const { need, stack: n, energy } of depth.tallies) {
    // odds of catching at least `need` shots; an ordinary guard on a red shot's target still counts
    const odds = shots.reduce((row, o) => {
      const p = o.ground ? 0 : o.mitigated ? 1 : o.guard;
      return row.map((v, i) => i === need ? v + (row[i - 1] ?? 0) * p : v * (1 - p) + (row[i - 1] ?? 0) * p);
    }, [1, ...Array(need).fill(0)]);
    ev += odds[need] * (stack * n + DEPTH_WORTH.energy * energy);
  }
  ev -= stack * depth.spent * 0.5;
  return ev - DEPTH_WORTH.exhaust * depth.exhaust.length;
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
  // Drawn precise catches and basic actions only: "정밀만 고르기".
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
