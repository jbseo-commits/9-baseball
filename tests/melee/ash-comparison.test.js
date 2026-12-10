import { expect, it } from 'vitest';
import { compileTurn, STATE_CUES } from '../../src/melee/stage/timeline.js';
import manifest from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { ASH_DRILLS, ashDrillLoadout, prepareAshDrill, seraDoctrineLoadout } from '../../src/melee/campaign/technique-drills.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { conceptDeck } from '../../src/melee/campaign/expedition-draft.js';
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

it('plays each expedition deck’s own cards and signature against the same six shots after the study', () => {
  const outcomes = doctrinesFor('sera').map((doctrine) => {
    const { seedInput, runMods, ...options } = seraDoctrineLoadout(doctrine);
    const { support, signature } = runMods.tech;
    const kinds = options.expeditionDeck.map((entry) => entry.replace(/\+8$/, ''));
    expect(kinds).toEqual([...conceptDeck(doctrine), support, signature]);
    const battle = prepareAshDrill(createBattle(seedInput, { ...options, run: runMods, encounter: boss }));
    const [lead, precise] = battle.hand;
    expect(battle.cards[lead]).toMatchObject({ plus: true, extra: 8 });
    expect(battle.energy).toBe(4);
    const plan = { ...emptyPlan(), covers: [{ source: lead, zone: 4 }, { source: precise, zone: 3 }], followup: battle.pilot.technique };
    const { events, state } = commitTurn(battle, plan);
    const contacts = events.filter((event) => event.type === 'shot');
    expect(contacts.map(({ zone }) => zone)).toEqual([3, 5, 8, 4, 8, 3]);
    expect(contacts.every(({ kind }) => kind === 'parry' || kind === 'guard')).toBe(true);
    expect(events.find(({ type }) => type === 'followup')?.kind).toBe(doctrine.technique);
    expect(state.pilot.conceptMarks[doctrine.id]).toBe(true);
    expect(state).toMatchObject({ turn: 2, phase: 'plan', player: { hp: 77 } });
    return [battle.cards[lead].kind, state.distance, state.pilot.opening];
  });
  expect(outcomes).toEqual([['ribbedWall', 'mid', 'shieldHold'], ['marshalGuard', 'close', null]]);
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

const fallenAshCases = ['far', 'mid', 'close'].flatMap((distance) => [
  [distance, false], [distance, true],
]);

function fallenAshBattle(distance, hp) {
  return prepareAshDrill(createBattle(2, {
    fighter: 'sera', startDistance: distance, playerHp: hp, encounter: boss,
    expeditionDeck: ['precise', 'wide+8', 'assist'], run: { pressure: 2 },
  }));
}

it.each(fallenAshCases)('keeps earned parry damage without a posthumous counter at %s (reduced=%s)', (distance, reducedMotion) => {
  const battle = fallenAshBattle(distance, 1);
  expect(battle.intent.shots.map(({ zone }) => zone)).toEqual([3, 5, 8, 4, 8, 3]);
  const precise = battle.hand.find((uid) => battle.cards[uid].kind === 'precise');
  expect(precise).toBeDefined();
  const outcome = commitTurn(battle, { ...emptyPlan(), covers: [{ source: precise, zone: 3 }] });
  expect(outcome.state.phase).toBe('lost');
  const resolved = outcome.events.filter(({ type }) => type === 'shot');
  expect(resolved.map(({ kind, playerHp }) => [kind, playerHp])).toEqual([['parry', 1], ['hit', 0]]);
  expect(outcome.state.enemy.hp).toBeLessThan(battle.enemy.hp);

  const script = compileTurn(outcome.events, { reducedMotion });
  const fatal = script.cues.find((cue) => cue.type === 'contact' && cue.shot === 1);
  expect(fatal).toBeDefined();
  expect(script.cues.filter((cue) => cue.type === 'ordnance' && !cue.back).map(({ shot }) => shot)).toEqual([0, 1]);
  expect(script.cues.filter((cue) => cue.type === 'contact').map(({ shot }) => shot)).toEqual([0, 1]);
  expect(script.cues.some((cue) => cue.t > fatal.t && cue.actor === 'hero' && (
    cue.type === 'lunge' || (cue.type === 'pose' && ['hero-counter', 'hero-ready'].includes(cue.pose))
  ))).toBe(false);
  expect(script.cues.some((cue) => cue.t > fatal.t && cue.fx === 'counterSlash')).toBe(false);
  expect(script.cues.find((cue) => cue.type === 'result')).toMatchObject({ result: 'lost' });

  const finalHp = { player: 0, enemy: outcome.state.enemy.hp };
  expect(script.cues.filter((cue) => cue.type === 'hp').at(-1)).toMatchObject(finalHp);
  // Skip replays STATE_CUES. Fold their HP updates as well; this is not a Pixi/browser skip test.
  const skippedHp = script.cues.filter((cue) => STATE_CUES.has(cue.type) && cue.type === 'hp').at(-1);
  expect(skippedHp).toMatchObject(finalHp);
  const down = script.cues.find((cue) => cue.type === 'pose' && cue.actor === 'hero' && cue.pose === 'hero-down');
  expect(down).toBeDefined();

  if (distance !== 'close') {
    const reflected = script.cues.find((cue) => cue.type === 'ordnance' && cue.back && cue.shot === 0);
    expect(reflected).toBeDefined();
    expect(reflected.t).toBeLessThan(fatal.t); // already launched before the fatal second contact
    const arrives = Math.round((reflected.t + reflected.dur) * 1000) / 1000;
    expect(arrives).toBeGreaterThan(fatal.t); // still in flight while the hero falls
    const arrivalHp = script.cues.find((cue) => cue.type === 'hp' && Math.abs(cue.t - arrives) < .001);
    expect(arrivalHp).toMatchObject(finalHp);
    expect(down.t).toBeGreaterThanOrEqual(arrives);
    for (const cue of script.cues.filter((cue) => cue.type === 'hp' && cue.t >= arrives)) {
      expect(cue).toMatchObject(finalHp); // no later HP rollback or loss of the already earned damage
    }
  }
});

it.each(fallenAshCases)('keeps the surviving six-contact path at %s (reduced=%s)', (distance, reducedMotion) => {
  const battle = fallenAshBattle(distance, 100);
  const precise = battle.hand.find((uid) => battle.cards[uid].kind === 'precise');
  const wide = battle.hand.find((uid) => battle.cards[uid].kind === 'wide');
  expect(precise).toBeDefined();
  expect(wide).toBeDefined();
  const outcome = commitTurn(battle, { ...emptyPlan(), covers: [{ source: precise, zone: 3 }, { source: wide, zone: 4 }] });
  expect(outcome.state.phase).not.toBe('lost');
  expect(outcome.state.enemy.hp).toBeLessThan(battle.enemy.hp);
  const script = compileTurn(outcome.events, { reducedMotion });
  const resolved = outcome.events.filter(({ type }) => type === 'shot');
  expect(script.cues.filter((cue) => cue.type === 'contact').map(({ shot }) => shot)).toEqual(resolved.map(({ index }) => index));
  expect(script.cues.filter((cue) => cue.type === 'hp').at(-1)).toMatchObject({
    player: outcome.state.player.hp, enemy: outcome.state.enemy.hp,
  });
  expect(script.cues.some((cue) => cue.type === 'pose' && cue.actor === 'hero' && cue.pose === 'hero-down')).toBe(false);
});
