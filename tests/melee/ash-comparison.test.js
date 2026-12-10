import { expect, it } from 'vitest';
import manifest from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { ASH_DRILLS, ashDrillLoadout, prepareAshDrill } from '../../src/melee/campaign/technique-drills.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';

const boss = createEncounter(ENEMIES['ASH-B01'], manifest, display['ASH-B01']);

it('plays the same production phase-two boss, opening hand and six shots for all three earned Sera branches', () => {
  const deck = ASH_DRILLS.sera.deck;
  const zones = [3, 5, 8, 4, 8, 3];
  const outcomes = ASH_DRILLS.sera.choices.map((tech) => {
    const { seedInput, runMods, ...options } = ashDrillLoadout('sera', tech);
    expect(options.expeditionDeck).toEqual(deck);
    expect(deck).toHaveLength(11);
    const original = createBattle(seedInput, { ...options, encounter: boss, run: runMods });
    const battle = prepareAshDrill(original);
    expect(original.enemy.phase).toBe(1);
    expect(battle.enemy).toMatchObject({ id: 'ASH-B01', phase: 2, hp: 66 });
    expect(battle.intent.shots.map((shot) => shot.zone)).toEqual(zones);
    expect(battle.hand.map((uid) => battle.cards[uid].kind)).toEqual(['wide', 'precise', 'cut']);
    const [wide, precise] = battle.hand;
    expect(battle.cards[wide].extra).toBe(8);
    expect(battle.hand).not.toContain(battle.pilot.technique);
    expect(battle.cards[battle.pilot.technique].kind).toBe(tech.signature);
    const plan = { ...emptyPlan(), covers: [{ source: wide, zone: 4 }, { source: precise, zone: 3 }],
      followup: battle.pilot.technique, mastery: true };
    expect(analysePlan(battle, plan)).toMatchObject({ valid: true, followup: { possible: true } });
    const { events, state } = commitTurn(battle, plan);
    const shots = events.filter((e) => e.type === 'shot');
    expect(shots.map((shot) => shot.zone)).toEqual(zones);
    expect(shots.every((shot) => ['guard', 'parry'].includes(shot.kind))).toBe(true);
    expect(events.find((e) => e.type === 'followup')?.mastery?.name).toBe(tech.capstone.name);
    expect(state).toMatchObject({ turn: 2, phase: 'plan', enemy: { hp: 6 } });
    return [tech.capstone.name, state.player.hp, state.distance];
  });
  expect(outcomes).toEqual([
    ['납골문 봉인', 85, 'mid'], ['흰 틈의 방벽', 80, 'mid'], ['철문 돌파', 77, 'close'],
  ]);
});

const fighterOutcomes = [
  ['liv', 'shaftGuard', [
    ['가시밭 쓸기', 'won', 77, 0, 'close'], ['굳은 축의 매듭', 'plan', 85, 12, 'close'],
  ]],
  ['hero', 'wide', [
    ['붉은 쐐기', 'plan', 77, 42, 'close'], ['무혈의 두 걸음', 'plan', 77, 42, 'mid'],
  ]],
  ['karna', 'cut', [
    ['화덕 파쇄', 'won', 77, 0, 'close'], ['재버팀 궤도', 'plan', 77, 12, 'close'],
  ]],
  ['ines', 'threadGuard', [
    ['찢어진 장막', 'plan', 77, 7, 'close'], ['쌍칼 잔흔', 'plan', 80, 16, 'mid'],
  ]],
];

it.each(fighterOutcomes)('%s earns both different finishes after six genuine contacts with the same hand', (fighter, kind, expected) => {
  const lesson = ASH_DRILLS[fighter];
  const hands = [];
  const outcomes = lesson.choices.map((tech) => {
    const { seedInput, runMods, ...options } = ashDrillLoadout(fighter, tech);
    const b = prepareAshDrill(createBattle(seedInput, { ...options, encounter: boss, run: runMods }));
    hands.push(b.hand.map((uid) => b.cards[uid]));
    const [guard, precise] = b.hand;
    expect(b.player.fighter).toBe(fighter);
    expect(b.cards[guard].kind).toBe(kind);
    expect(b.cards[precise].kind).toBe('precise');
    expect(b.cards[b.pilot.technique].kind).toBe(tech.signature);
    const plan = { ...emptyPlan(), covers: [{ source: guard, zone: 4 }, { source: precise, zone: 3 }],
      followup: b.pilot.technique, mastery: true };
    expect(analysePlan(b, plan)).toMatchObject({ valid: true, followup: { possible: true } });
    const { events, state } = commitTurn(b, plan);
    const contacts = events.filter((e) => e.type === 'shot');
    expect(contacts.map((e) => e.zone)).toEqual([3, 5, 8, 4, 8, 3]);
    expect(contacts.every((e) => ['guard', 'parry'].includes(e.kind))).toBe(true);
    const finish = events.find((e) => e.type === 'followup');
    expect(finish?.kind).toBe(tech.signature);
    expect(events.indexOf(finish)).toBeGreaterThan(events.indexOf(contacts.at(-1)));
    expect(commitTurn(b, { ...plan, covers: [] }).events.some((e) => e.type === 'followup')).toBe(false);
    return [finish.mastery.name, state.phase, state.player.hp, state.enemy.hp, state.distance];
  });
  expect(hands[0]).toStrictEqual(hands[1]);
  expect(outcomes).toEqual(expected);
});
