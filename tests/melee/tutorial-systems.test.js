import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { analysePlan, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { createGatePractice, gateLessons, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { GATE_FIGHTS, GATE_START, gateFight } from '../../src/melee/campaign/trust-gate.js';
import { egoExchange, egoOpening } from '../../src/melee/campaign/ego-gate.js';
import { gateStoryScene, STORY_START } from '../../src/melee/campaign/gate-story.js';
import { fightOpener } from '../../src/melee/ui/order-dialogue.js';
import { recommendZone } from '../../src/melee/engine/suggest.js';
import { playGateFight } from './gate-fight.js';

// docs/melee/TUTORIAL-ALL-SYSTEMS.ko.md의 1장을 네 갈래(검사·리브 × 에고·덱빌딩)마다 따로 대조한다.
// 싸움을 실제 규칙으로 끝까지 치르고, 그 기록에서 시스템마다 겪은 증거를 찾는다. 새 시스템은 여기에도 적어야 한다.
const doc = readFileSync(new URL('../../docs/melee/TUTORIAL-ALL-SYSTEMS.ko.md', import.meta.url), 'utf8');
const ALL = [...doc.matchAll(/^\| ([A-G]\d+) \|/gm)].map(m => m[1]);

function ego(fighter, orders = () => []) {
  const turns = []; let carry = GATE_START;
  for (let i = 0; i < GATE_FIGHTS; i++) { const p = playGateFight(fighter, carry, orders(i)); turns.push(...p.rounds); carry = p.carry; }
  return turns;
}
function deck(fighter) {
  const turns = []; let checkpoint = null;
  for (const [index, lesson] of gateLessons(fighter).entries()) {
    const before = createGatePractice(index, fighter, checkpoint);
    const plan = { ...emptyPlan(), move: ['mid', 'close'].includes(gateLessons(fighter)[index + 1]?.distance) && lesson.distance !== gateLessons(fighter)[index + 1].distance,
      finisher: !!lesson.secured, covers: [] };
    for (const source of before.hand) {
      if (before.cards[source].kind === lesson.followup) { plan.followup = source; continue; }
      const zone = recommendZone(before, plan, source);
      if (zone != null) plan.covers = [...plan.covers, { source, zone }];
    }
    const result = commitTurn(before, plan);
    expect(reviewGatePractice(index, result, fighter).passed, lesson.id).toBe(true);
    turns.push({ before, events: result.events, analysis: result.analysis ?? analysePlan(before, plan), decision: { plan } });
    checkpoint = result.state;
  }
  return turns;
}

const SAID = { ...STORY_START, response: 'knock' };
const covers = t => t.flatMap(x => x.analysis.covers.map(c => c.def?.shape));
const shots = t => t.flatMap(x => x.events.filter(e => e.type === 'shot'));
const both = {
  A1: t => t.every(x => x.before.intent.shots.length),
  A2: t => t.every(x => x.before.hand.length),
  A3: t => t.some(x => x.decision.plan.covers.length + x.decision.plan.move + x.decision.plan.finisher > 1),
  A4: t => covers(t).includes('row') && covers(t).includes('cross'),
  A5: t => shots(t).some(e => e.kind === 'guard') && shots(t).some(e => e.kind === 'parry'),
  A6: t => t.some(x => x.analysis.preciseZone != null),
  A7: t => t.some(x => x.analysis.connect > 0),
  A8: t => t.some(x => x.before.intent.shots.some(s => s.red != null)),
  A10: t => new Set(t.map(x => x.before.distance)).size === 3 && t.some(x => x.decision.plan.move),
  A12: t => t.some(x => x.before.enemy.aim > 0),
  A13: t => t.some(x => x.before.hand.some(u => x.before.cards[u].plus)),
  A14: t => shots(t).some(e => e.finisher),
  A11: t => t.length && [gateStoryScene(1, SAID, 'hero'), gateStoryScene(1, SAID, 'liv')].every(s => /쏘고 나/.test(s.lines.map(l => l[1]).join())), // 추격은 3장. 1장은 재장전 틈을 말로 짚는다
  B2: t => t.some(x => x.events.some(e => e.type === 'followup')),
  D1: t => t.some(x => x.before.intent.shots.length > 1),
};
const only = {
  G3: (t, f) => egoOpening({ ...STORY_START, node: 'weapon' }, f).lines.length > 0 && t.every(x => x.order), // 손은 전사의 것, 나는 말만 한다
  C1: t => t.every(x => x.order),
  C2: t => t.some(x => x.decision.active.length || x.decision.held.length),
  C3: t => t.some(x => x.decision.refused),
  // 오르는 길은 권한 말로, 떨어지는 길은 첫 말을 그대로 두거나 셋째 싸움에서 틀렸을 때 만난다
  C4: (t, f) => t.some(x => x.delta > 0) && ego(f, i => (i === 2 ? (f === 'hero' ? ['hold', 'hold'] : ['press', 'press']) : [])).some(x => x.delta < 0),
  // 검사는 둘째 싸움 앞에서, 리브는 넷째 싸움 앞에서 먼저 말을 청한다
  C5: (t, f) => (f === 'liv' ? /‘괜찮아, 쳐’라고 해 줄래/ : /다시 말해 봐/).test(fightOpener(f, f === 'liv' ? 3 : 1, t.slice(0, f === 'liv' ? 6 : 2).map((r, i) => ({ ...r, fight: i >> 1 })))),
  C6: (t, f) => { // 거부 바로 뒤의 싸움은 화해로 연다
    const i = [1, 2].find(n => t.slice(0, n * 2).slice(-2).some(r => r.decision.refused));
    return /다시/.test(fightOpener(f, i, t.slice(0, i * 2).map((r, k) => ({ ...r, fight: k >> 1 }))));
  },
  C7: t => t.at(-1).united && !t.at(-2).united,
  E3: t => t[2].before.player.hp < 100,
  F2: (t, f) => t.slice(0, 2).some(r => r.spot != null) &&
    egoExchange('wound', { ...STORY_START, response: 'knock' }, f, null, '복부').lines[0][1].includes('복부'),
};

it('목록에는 57개 시스템이 번호를 달고 있다', () => {
  expect(new Set(ALL).size).toBe(57);
  for (const id of [...Object.keys(both), ...Object.keys(only)]) expect(ALL, id).toContain(id);
});

it.each(['hero', 'liv'].flatMap(f => ['ego', 'deck'].map(m => [f, m])))('1장 %s · %s: 맡은 시스템을 하나도 빠뜨리지 않는다', (fighter, mode) => {
  const turns = mode === 'ego' ? ego(fighter) : deck(fighter);
  const want = mode === 'ego' ? { ...both, ...only } : both;
  expect(Object.keys(want).filter(id => !want[id](turns, fighter))).toEqual([]);
});

it.each(['hero', 'liv'])('%s: 권한 지시를 따르는 싸움은 모두 이 전사의 지시다', fighter => {
  for (let i = 0; i < GATE_FIGHTS; i++) expect(gateFight(fighter, i).rounds).toHaveLength(2);
});
