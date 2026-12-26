import { ASH } from './ash.js';
import { BELL } from './bell.js';
import { GLASS } from './glass.js';
import { KILN } from './kiln.js';
import { KITE } from './kite.js';
import { NAIL } from './nail.js';
import { REEL } from './reel.js';
import { ROOT } from './root.js';
import { SCRIPT } from './script.js';
import { TIDE } from './tide.js';
import { dice } from './kit.js';

export const RULES = Object.freeze({ ...BELL, ...KITE, ...REEL, ...KILN, ...SCRIPT, ...GLASS, ...ROOT, ...ASH, ...TIDE, ...NAIL });

export const ruleOf = state => state.encounter?.rule ? RULES[state.encounter.id] ?? null : null;

const context = (state, turn = state.turn, distance = state.distance) => ({ n: turn, d: distance, phase: state.enemy.phase ?? 1, m: state.enemy.rule ?? {}, answer: state.enemy.answer, dice: dice(state) });

/** 지도에서 미리 알려 줄 공격들: 규칙을 몇 턴 굴려 본 박자 묶음 (전투의 뽑기와는 무관하다) */
export function rulePackets(id) {
  const rule = RULES[id];
  if (!rule) return [];
  const boss = id.includes('-B'), out = [];
  for (const phase of boss ? [1, 2] : [1]) for (const d of ['far', 'mid', 'close']) {
    let m = {};
    for (let n = 1; n <= 6; n++) {
      const ctx = { n, d, phase, m, answer: null, dice: dice({ seed: 1, encounter: { id } }) }, plan = rule.plan(ctx);
      if (plan.tone !== 'open') out.push(plan.beats);
      const { push, bind, heal, ...memory } = rule.learn(ctx, { hits: [], parries: [], guards: [], evaded: false, perfect: false, dealt: 6, broken: false, covered: [], centers: [], moved: false, move: null });
      m = memory;
    }
  }
  return out;
}

export const planRule = state => ruleOf(state)?.plan(context(state)) ?? null;

/** 한 턴에 있었던 일. 규칙은 이것만 보고 배운다. */
export function ruleReport(events, analysis, { from, to, dealt, broken }) {
  const shots = events.filter(e => e.type === 'shot'), of = kind => shots.filter(e => e.kind === kind && !e.ground).map(e => e.zone);
  const hurt = shots.filter(e => e.kind === 'hit');
  return {
    hits: hurt.filter(e => !e.ground).map(e => e.zone), parries: of('parry'), guards: of('guard'),
    evaded: shots.some(e => e.kind === 'evade'), perfect: !hurt.length, dealt, broken,
    covered: analysis.covered, centers: analysis.covers.map(c => c.zone),
    moved: from !== to, move: events.find(e => e.type === 'move' && e.to !== e.from || e.type === 'move' && e.reason === 'chase')?.reason ?? null,
  };
}

/** 배운 것을 적에게 남긴다 → { push, bind, heal }: 거리, 속박, 회복은 전투가 처리한다 */
export function learnRule(state, before, report) {
  const rule = ruleOf(state);
  if (!rule) return null;
  const { push = 0, bind = null, heal = 0, ...memory } = rule.learn({ ...context(state, before.turn, before.distance), m: before.enemy.rule ?? {} }, report);
  state.enemy.rule = memory;
  return { push, bind, heal };
}
