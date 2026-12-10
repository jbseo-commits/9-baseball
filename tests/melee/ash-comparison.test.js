import { expect, it } from 'vitest';
import manifest from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { ASH_DRILL_CHOICES, ashDrillLoadout, prepareAshDrill } from '../../src/melee/campaign/technique-drills.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';

const boss = createEncounter(ENEMIES['ASH-B01'], manifest, display['ASH-B01']);

it('plays the same production phase-two boss, opening hand and six shots for all three earned Sera branches', () => {
  const deck = ashDrillLoadout(ASH_DRILL_CHOICES[0]).expeditionDeck;
  const zones = [3, 5, 8, 4, 8, 3];
  const outcomes = ASH_DRILL_CHOICES.map((tech) => {
    const { seedInput, runMods, ...options } = ashDrillLoadout(tech);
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
