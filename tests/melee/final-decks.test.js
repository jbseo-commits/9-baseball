import { describe, expect, it } from 'vitest';
import { FINAL_DECKS, FINAL_BUILDS, finalBuild, finalDeckLoadout, earnedDeckPractice } from '../../src/melee/campaign/final-decks.js';
import { buildExchangeReview } from '../../src/melee/campaign/exchange-review.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { DECK_DOCTRINES } from '../../src/melee/campaign/deck-doctrines.js';
import { techTreeFor } from '../../src/melee/campaign/tech-trees.js';
import { createRun } from '../../src/melee/campaign/deck-run.js';
import { doctrineCel } from '../../src/melee/art/doctrines.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { FIGHTERS } from '../../src/melee/engine/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

describe('final deck encounters', () => {
  it('offers all roster fighters and has a distinct authored contact for every capstone pair', () => {
    expect(Object.keys(FINAL_DECKS)).toEqual(FIGHTERS.map(({ id }) => id));
    for (const [fighter, doctrines] of Object.entries(DECK_DOCTRINES)) {
      for (const doctrine of doctrines) {
        const tree = techTreeFor(fighter, doctrine.id);
        const images = tree.nodes.filter(({ stage }) => stage === 5).map(({ effects }) =>
          doctrineCel(fighter, doctrine.technique + '-' + effects.capstone.mode, undefined, true));
        expect(images).toHaveLength(2);
        expect(images).not.toContain(null);
        expect(images[0]).not.toEqual(images[1]);
      }
    }
  });
  it.each(['ember-hew', 'shadow-trail'])('opens a learned %s using only the saved deck and current equipment', (doctrine) => {
    const fighter = doctrine === 'ember-hew' ? 'karna' : 'ines';
    const fresh = createRun(fighter, 94, null, doctrine);
    const stop = { act: 2 };
    expect(earnedDeckPractice(fresh, stop)).toBeNull();
    const run = { ...fresh, hp: 71, index: 7, tree: ['right-fork','right-form','right-tempo','right-relay','right-mastery'],
      relics: ['bandage'], technique: null, fieldPrep: true };
    const saved = structuredClone(run);
    const practice = earnedDeckPractice(run, stop);
    expect(practice.ground).toBe(fighter === 'ines');
    expect(practice.loadout).toMatchObject({ expeditionDeck: run.deck, playerHp: 71,
      runMods: { relics: ['bandage'], pressure: 2, techniqueIndex: undefined } });
    expect(practice.loadout.runMods).not.toHaveProperty('loan');
    expect(practice.loadout.runMods).not.toHaveProperty('openingCards');
    expect(earnedDeckPractice({ ...run, pending: true }, stop)).toBeNull();
    expect(run).toEqual(saved);
  });
  const examples = Object.keys(FINAL_DECKS).flatMap((id) =>
    FINAL_BUILDS[id].flatMap((build, i) => build.ground ? [] : [[id, i]]));
  it.each(examples)('%s build %i resolves placed cards, missed guards and optional mastery independently', async (fighter, choice) => {
    const build = finalBuild(fighter, choice);
    const loadout = finalDeckLoadout(fighter, choice);
    const { encounter } = await loadEncounter('ASH-E02', build.backdrop);
    const state = createBattle(loadout.seedInput, { ...loadout, run: loadout.runMods, encounter: buildExchangeReview(encounter, 9) });
    const covers = state.hand.flatMap((source, i) => {
      const zone = build.placements[i][1];
      return zone == null ? [] : [{ source, zone }];
    });
    const mods = state.hand.filter((_, i) => build.placements[i][1] == null);
    const plan = { ...emptyPlan(), covers, mods, followup: state.pilot.technique, mastery: true };
    expect(analysePlan(state, plan)).toMatchObject({ valid: true, connect: covers.length - 1 });
    const full = commitTurn(state, plan);
    const shots = full.events.filter(({ type }) => type === 'shot');
    expect(shots).toHaveLength(9);
    expect(new Set(shots.map(({ zone }) => zone)).size).toBe(9);
    expect(shots.every(({ kind }) => kind === 'parry' || kind === 'guard')).toBe(true);
    expect(full.events.find(({ type }) => type === 'followup')?.mastery?.name).toBe(loadout.runMods.tech.capstone.name);
    expect(full.state.pilot.masterySpent).toBe(true);
    expect(full.state.player.hp).toBe(100);
    const partial = commitTurn(state, { ...plan, covers: covers.slice(0, -1) });
    expect(partial.events.some((e) => e.type === 'shot' && e.kind === 'hit')).toBe(true);
    expect(partial.state.player.hp).toBeLessThan(100);
    expect(compileTurn(partial.events).cues.some(({ text }) => text === '9존 연속 방어')).toBe(false);
    const plain = commitTurn(state, { ...plan, mastery: false });
    expect(plain.events.some((e) => e.mastery)).toBe(false);
    expect(plain.state.pilot.masterySpent).toBeFalsy();
  });
});
