import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { analysePlan, commitTurn, createBattle, emptyPlan, FIGHTERS, hitDamage } from '../../src/melee/engine/index.js';
import { candidatePlans, scorePlan, STRATEGIES } from '../../src/melee/engine/bots.js';
import { contactPose } from '../../src/melee/stage/timeline.js';
import { zoneForecast } from '../../src/melee/ui/zone-forecast.js';

async function encounter(id) {
  const region = REGIONS.find((entry) => entry.id === ENEMIES[id].family);
  return (await loadEncounter(id, region.backdrop)).encounter;
}

describe('expedition presentation and test bot', () => {
  it('considers legal evasion only on a ground attack and scores the same damage as combat', async () => {
    expect(candidatePlans(createBattle(11)).some(({ plan }) => plan.evade)).toBe(false);
    const battle = createBattle(11, { encounter: await encounter('NAIL-N03') });
    const plan = STRATEGIES.greedy(battle);
    expect(plan).toMatchObject({ evade: true, move: false, finisher: false });
    expect(analysePlan(battle, plan).valid).toBe(true);
    expect(analysePlan(battle, { ...emptyPlan(), evade: true })).toMatchObject({ valid: true, cost: 1 });
    const exposed = analysePlan(battle, emptyPlan());
    const damage = exposed.shots.reduce((sum, shot) => sum + hitDamage('far', shot.red || shot.ground, battle.enemy.aim), 0);
    expect(scorePlan(battle, exposed)).toBe(-damage);
  });

  it('clears the ground engineer and phase-changing ground boss with no human input', async () => {
    for (const id of ['NAIL-N03', 'BELL-B01']) {
      let state = createBattle(11, { encounter: await encounter(id) });
      while (state.phase === 'plan' && state.turn <= 40) state = commitTurn(state, STRATEGIES.greedy(state)).state;
      expect(state.phase, id).toBe('won');
      expect(state.stats.evades, id).toBeGreaterThan(0);
    }
  });

  it('keeps ground, piercing and normal intent independent when they share a body zone', () => {
    const intent = { shots: [{ weights: { 4: 1 } }, { red: 4 }, { ground: true, zone: 4, visual: { pattern: { zones: [4, 8] } } }] };
    const blocked = zoneForecast(intent, { covered: [4], preciseZone: 4 });
    expect(blocked).toHaveLength(9);
    expect(blocked[4]).toMatchObject({ normal: true, piercing: true, ground: true, evaded: false, answered: false });
    expect(blocked[8]).toMatchObject({ ground: true, evaded: false, answered: false });
    expect(zoneForecast(intent, { covered: [4], preciseZone: 4, evade: true })[4]).toMatchObject({ evaded: true, answered: true });
    expect(zoneForecast(intent, { covered: [4], preciseZone: 1, evade: true })[4].answered).toBe(false);
  });

  it('uses each selected starting deck and nine ward frames in expedition battles', async () => {
    const foe = await encounter('TIDE-N01');
    for (const fighter of FIGHTERS) {
      const state = createBattle(11, { fighter: fighter.id, encounter: foe, playerHp: 73 });
      expect(state.player).toMatchObject({ hp: 73, fighter: fighter.id });
      expect(Object.values(state.cards).map(({ kind }) => kind)).toEqual(fighter.startDeck);
      for (let zone = 0; zone < 9; zone++) {
        const art = FIGHTER_ART[fighter.id];
        expect(art.clip(contactPose('guard', zone))).toMatchObject({ row: 'wards' });
        expect(art.clip(contactPose('parry', zone)).frames[0].i).toBe(zone);
      }
    }
  });

  it('schedules ten seed-reproducible fights across three distinct acts with manifest bosses', () => {
    const schedule = expeditionBattles(11);
    expect(schedule).toEqual(expeditionBattles(11));
    expect(schedule).toHaveLength(10);
    expect(schedule[0].enemy).toBeNull();
    expect(schedule.filter((battle) => battle.endOfAct).map((battle) => ENEMIES[battle.enemy].tier)).toEqual(['boss', 'boss', 'boss']);
  });
});
