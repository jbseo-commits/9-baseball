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
import { createNightRange, followNight, learnAtNight, nightCards, nightDemo, nightRounds, nightWish, openPile, turnPile } from '../../src/melee/campaign/camp-night.js';
import { cardPrice, nightScene, pileLine, rangeLine, REST, TAP_LINE, AXIS } from '../../src/melee/campaign/camp-night-story.js';
import { campAtNight, createRun } from '../../src/melee/campaign/deck-run.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { nextPage, selectPromise } from '../../src/melee/campaign/hearth.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { timed } from '../../src/melee/engine/timing.js';
import { pairCue } from '../../src/melee/ui/bell-cues.js';
import { CARD_DEFS } from '../../src/melee/engine/content.js';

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

it('목록에는 59개 시스템이 번호를 달고 있다', () => {
  expect(new Set(ALL).size).toBe(59);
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

// ── 2장 모닥불 ──
function night(fighter, ego, timing) {
  const shots = ['range', 'break'].flatMap(scene => {
    let state = createNightRange(fighter, scene);
    return nightRounds(scene).map((round, at) => {
      const result = followNight(commitTurn(state, nightDemo(state, scene, at), timing), scene, at), before = state;
      state = result.state;
      return { ...result, id: round.id, before };
    });
  });
  const run = createRun(fighter, 3, null, doctrinesFor(fighter)[0].id);
  const pile = [openPile(run)]; while (!pile.at(-1).fatigue.damage) pile.push(turnPile(pile.at(-1)));
  return { shots, run, pile, cards: nightCards(run).map(k => CARD_DEFS[k]) };
}
const said = (scene, fighter) => nightScene(scene, fighter).lines.map(l => l[1]).join(' ');
const NIGHT = {
  A15: n => n.pile.length === 4 && /다시 섞/.test(pileLine({ deck: 7, fatigue: n.pile.at(-1).fatigue.damage }, 3)) && n.pile.at(-1).player.hp < 100,
  E1: (n, f) => doctrinesFor(f).length === 2 && !!said('deck', f),
  B3: (n, f) => doctrinesFor(f).every(d => pairCue(CARD_DEFS[DECK_CONCEPTS[d.id].lead])),
  B1: (n, f) => n.shots[0].state.pilot.charge === 2 && n.shots[1].analysis.focus && /검기|장력/.test(rangeLine('spend', { was: true, fighter: f })),
  A9: n => n.shots[2].events.some(e => e.kind === 'evade'),
  D4: n => ['precise', 'connect', 'evade'].every(id => n.shots.find(s => s.id === id).events.some(e => e.type === 'interrupt')),
  D7: (n, f) => n.shots.slice(3).every(s => s.before.intent.gimmick) && /버릇/.test(said('break', f)),
  G2: (n, f) => /연습·도전/.test(said('break', f)),
  B5: (n, f) => n.shots.at(-1).events.some(e => e.type === 'strike') && n.cards.some(c => c.strike),
  B4: (n, f) => n.cards.some(c => cardPrice(c, AXIS[f]).some(t => t.startsWith(AXIS[f]))),
  B6: (n, f) => n.cards.some(c => c.hpCost) && n.cards.some(c => c.exhaust) && learnAtNight(n.run, n.cards[0].kind).run.deck.length === n.run.deck.length,
  F3: (n, f) => { const page = nextPage([], f); return selectPromise(n.run, { kept: [] }, page.choices[0].id).gatePromise?.id === page.choices[0].id; },
  E7: n => Object.keys(REST).length === 3 && ['upgrade', 'remove'].every(way => campAtNight(n.run, { [way]: 0 }).camps),
  F4: (n, f) => /적어 둘게/.test(said('leave', f)),
};
it.each(['hero', 'liv'].flatMap(f => [true, false].map(ego => [f, ego])))('2장 %s · 에고 %s: 맡은 시스템을 하나도 빠뜨리지 않는다', (fighter, ego) => {
  const n = night(fighter, ego, ego ? undefined : { marks: [] });
  for (const id of Object.keys(NIGHT)) expect(ALL, id).toContain(id);
  expect(Object.keys(NIGHT).filter(id => !NIGHT[id](n, fighter))).toEqual([]);
  if (ego) expect(nightWish(n.run)).toBeTruthy(); // 카드에 손을 뻗고 신뢰가 움직인다
  else expect(n.shots[0].events.some(e => e.type === 'shot' && timed(e)) && TAP_LINE).toMatch(/닿는 순간/); // A17
});
