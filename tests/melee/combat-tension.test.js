import { describe, expect, it } from 'vitest';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import normalManifest from '../../docs/melee/enemy-roster/production/BELL-N01/manifest.json';
import eliteManifest from '../../docs/melee/enemy-roster/production/BELL-E01/manifest.json';
import bossManifest from '../../docs/melee/enemy-roster/production/BELL-B01/manifest.json';
import { createRun, runBattleMods } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter, rageCountdown } from '../../src/melee/engine/encounter.js';
import { ARCHER, RUN_TUNING, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

// 긴박감 가안 (2026-12-16): an expedition patrol outlasts one 일섬, and non-boss enemies add a shot from the rage turn.
const encounterFor = (id, manifest) => createEncounter(ENEMIES[id], manifest, display[id]);
const deck = Array(10).fill('assist');
const RAGE = RUN_TUNING.rageTurn[0]; // act 1
const expedition = (encounter, mods = { pressure: 0, rage: RAGE, relics: [] }) =>
  createBattle(7, { encounter, expeditionDeck: deck, fighter: 'sera', run: mods });

function untilTurn(state, turn) {
  let s = state;
  while (s.turn < turn && s.phase === 'plan') s = commitTurn(s, emptyPlan()).state;
  return s;
}

describe('combat tension (가안)', () => {
  it('gives an expedition patrol more HP than one 일섬 while the map campaign keeps its patrol', () => {
    const normal = encounterFor('BELL-N01', normalManifest);
    expect(RUN_TUNING.normalHp).toBeGreaterThan(ARCHER.finisherDamage);
    expect(expedition(normal).enemy.hp).toBe(RUN_TUNING.normalHp);
    expect(createBattle(7, { encounter: normal, fighter: 'sera' }).enemy.hp).toBe(normal.hp);
    // the act pressure still scales on top of it
    expect(expedition(normal, { pressure: 1, rage: RAGE, relics: [] }).enemy.hp)
      .toBe(Math.round(RUN_TUNING.normalHp * (1 + RUN_TUNING.pressureHp)));
    const elite = encounterFor('BELL-E01', eliteManifest);
    expect(expedition(elite).enemy.hp).toBe(elite.hp);
  });

  it('looses one more shot at an unused zone every turn from the rage turn on, and says so', () => {
    const normal = encounterFor('BELL-N01', normalManifest);
    let state = expedition(normal);
    expect(rageCountdown(state)).toBe(RAGE - 1);
    const calm = [];
    while (state.turn < RAGE) {
      expect(state.intent.rage).toBeUndefined();
      expect(state.intent.shots.some((shot) => shot.rage)).toBe(false);
      calm.push(state.intent.shots.length);
      state = commitTurn(state, emptyPlan()).state;
      if (state.phase !== 'plan') break;
    }
    expect(state.phase).toBe('plan');
    for (let turn = RAGE; turn < RAGE + 3 && state.phase === 'plan'; turn++) {
      expect(state.turn).toBe(turn);
      expect(rageCountdown(state)).toBe(0);
      expect(state.intent.rage).toBe(true);
      const raged = state.intent.shots.filter((shot) => shot.rage);
      expect(raged).toHaveLength(1);
      const others = state.intent.shots.filter((shot) => !shot.rage).map((shot) => shot.zone);
      expect(others).not.toContain(raged[0].zone);
      // the stage can draw the extra arrow like any single shot
      const { events } = commitTurn(state, emptyPlan());
      expect(events.some((event) => event.type === 'shot' && event.zone === raged[0].zone)).toBe(true);
      expect(() => compileTurn(events, { reducedMotion: true })).not.toThrow();
      state = commitTurn(state, emptyPlan()).state;
    }
  });

  it('never rages outside an expedition or in a boss fight', () => {
    const normal = encounterFor('BELL-N01', normalManifest);
    const campaign = untilTurn(createBattle(7, { encounter: normal, fighter: 'sera' }), RAGE + 1);
    expect(rageCountdown(campaign)).toBeNull();
    expect(campaign.intent.rage).toBeUndefined();
    const boss = encounterFor('BELL-B01', bossManifest);
    const bossFight = untilTurn(expedition(boss), RAGE + 1);
    expect(rageCountdown(bossFight)).toBeNull();
    expect(bossFight.intent.shots.some((shot) => shot.rage)).toBe(false);
  });

  it('arms the clock through the expedition mods only', () => {
    const run = createRun('sera', 11, null, 'ossuary-wall');
    const schedule = expeditionBattles(run.seed, run);
    // act 1 rages early; acts 2·3 already add a shot by act pressure and rage later
    for (const stop of schedule) expect(runBattleMods(run, stop).rage).toBe(RUN_TUNING.rageTurn[stop.act]);
    expect(RUN_TUNING.rageTurn[1]).toBeGreaterThan(RUN_TUNING.rageTurn[0]);
  });
});
