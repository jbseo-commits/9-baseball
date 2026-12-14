// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { doctrineCel } from '../../src/melee/art/doctrines.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { chooseRunReward, chooseRunTree, createRun, equippedTechnique, finishRunStop, readDeckRun, rewardOptions, runBattleMods, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { conceptDeck } from '../../src/melee/campaign/expedition-draft.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../../src/melee/campaign/technique-drills.js';
import { CARD_DEFS, FIGHTERS, analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { candidatePlans } from '../../src/melee/engine/bots.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const variants = FIGHTERS.flatMap(({ id }) => doctrinesFor(id).map((option) => [id, option]));
const win = { player: { hp: 79 }, log: [] };

function practicePlan(battle, kind) {
  const hand = battle.hand.find((uid) => battle.cards[uid].kind !== 'precise');
  const precise = (zone) => ({ source: battle.hand.find((uid) => battle.cards[uid].kind === 'precise'), zone });
  const cover = (zone) => ({ source: hand, zone });
  const plan = { covers: [precise(4)], followup: battle.pilot.technique };
  if (kind === 'emberHew') plan.mods = [hand];
  if (kind === 'haftBrace') plan.covers = [precise(1), cover(4)];
  if (kind === 'crossRiposte') plan.covers.push(cover(5));
  if (kind === 'hookBind' || kind === 'hookReap') plan.covers.push(cover(4));
  if (kind === 'shieldHold' || kind === 'shieldRush') plan.covers = [cover(4)];
  if (kind === 'shadowStep') plan.covers = [];
  return plan;
}

beforeEach(() => localStorage.clear());

describe('five expedition fighters, ten functional doctrines', () => {
  it('migrates a six-card legacy deck before applying the current minimum', () => {
    const run = createRun('sera', 14);
    const legacy = { ...run, version: 1, deck: ['wide', 'wide+', 'assist', 'shieldRush', 'heavy', 'stance'], technique: 3 };
    localStorage.setItem('melee:deck-run:v1:sera', JSON.stringify(legacy));
    const saved = readDeckRun('sera');
    expect(saved.deck).toEqual([...legacy.deck, 'precise', 'precise']);
    expect(equippedTechnique(saved)).toMatchObject({ index: 3, def: { kind: 'shieldRush' } });
    saveDeckRun(saved);
    expect(readDeckRun('sera').deck).toEqual(saved.deck);
  });

  it('provides two distinct playable decks per fighter and deterministic signature rewards after the gate', () => {
    expect(variants).toHaveLength(10);
    expect(new Set(variants.map(([, option]) => option.technique)).size).toBe(10);
    for (const { id } of FIGHTERS) {
      const [a, b] = doctrinesFor(id);
      expect(a.deck).not.toEqual(b.deck);
      for (const option of [a, b]) {
        const run = createRun(id, 44, null, option.id);
        const schedule = expeditionBattles(run.seed);
        expect(run.deck).toEqual(conceptDeck(option));
        expect(run.deck).toHaveLength(10);
        expect(CARD_DEFS[option.technique].owner).toBe(id);
        const pending = finishRunStop(run, 0, schedule, win);
        saveDeckRun(pending);
        const saved = readDeckRun(id);
        expect(saved).toMatchObject({ doctrine: option.id, hp: 79, pending: true, index: 0 });
        expect(rewardOptions(saved, schedule[0])).toEqual(rewardOptions(pending, schedule[0]));
        expect(rewardOptions(saved, schedule[0])[0].kind).toBe(option.technique);
        expect(doctrineCel(id, option.technique)).toBeTruthy();
        const next = chooseRunReward(chooseRunTree(saved, 0, 'left-fork'), 0, schedule[0], { kind: option.technique });
        expect(chooseRunReward(next, 0, schedule[0], { kind: option.technique })).toBe(next);
        expect(equippedTechnique(next).def.kind).toBe(option.technique);
        const battle = createBattle(schedule[1].seed, { fighter: id, expeditionDeck: next.deck, run: runBattleMods(next, schedule[1]) });
        expect(battle.cards[battle.pilot.technique].kind).toBe(option.technique);
        expect(battle.deck.length + battle.hand.length + battle.discard.length).toBe(next.deck.length - 1);
      }
    }
  });

  it('puts the earned signature on a compatible normal encounter with its tools in the actual opening hand', async () => {
    for (const [fighter, option] of variants) {
      const run = createRun(fighter, 1, null, option.id);
      const stops = expeditionBattles(run.seed, run);
      expect(stops).toHaveLength(expeditionBattles(run.seed).length);
      expect(stops.slice(2)).toEqual(expeditionBattles(run.seed).slice(2));
      const pending = finishRunStop(run, 0, stops, win);
      const next = chooseRunReward(chooseRunTree(pending, 0, 'left-fork'), 0, stops[0], { kind: option.technique });
      const stop = stops[1];
      const { encounter } = await loadEncounter(stop.enemy, stop.region.backdrop);
      const battle = createBattle(stop.seed, { fighter, encounter, startDistance: stop.distance,
        expeditionDeck: next.deck, run: runBattleMods(next, stop) });
      expect(battle.hand).toHaveLength(3);
      expect(battle.hand.slice(0, 2).map((uid) => battle.cards[uid].kind)).toEqual(stop.openingCards.slice(0, 2));
      expect(candidatePlans(battle).some(({ a }) => a.followup?.kind === option.technique && a.followup.possible),
        option.technique).toBe(true);
    }
  });

  it.each(variants.map(([fighter, option]) => ({ fighter, technique: option.technique })))(
    '$fighter plays $technique with its authored motion cues', async ({ fighter: id, technique: kind }) => {
    const drill = TECHNIQUE_DRILLS[kind];
    const assets = await loadEncounter(drill.ground ? 'SCRIPT-N01' : 'ASH-E02', drill.ground ? 'high' : 'grave');
    const encounter = techniqueDrillEncounter(assets.encounter, drill);
    const deck = [kind + '+', 'precise', drill.card, drill.card];
    const battle = createBattle(18, { fighter: id, encounter, expeditionDeck: deck, run: { techniqueIndex: 0 }, startDistance: drill.distance });
    const plan = practicePlan(battle, kind);
    expect(analysePlan(battle, plan)).toMatchObject({ valid: true, followup: { kind, possible: true } });
    const { state, events } = commitTurn(battle, plan);
    const action = events.find((event) => event.type === 'followup');
    expect(action).toMatchObject({ kind, enemyDamage: CARD_DEFS[kind].damage ?? 0 });
    const art = FIGHTER_ART[id];
    const script = compileTurn(events, { doctrineArt: true, exchangeMoves: art.exchangeMoves });
    const poses = script.cues.filter((cue) => cue.type === 'pose' && cue.actor === 'hero');
    const authored = poses.filter(({ pose }) => pose.startsWith(kind === 'crossRiposte' ? 'hero-exchange-' : `hero-technique-${kind}-`));
    expect(new Set(authored.map(({ pose }) => pose)).size).toBeGreaterThanOrEqual(4);
    expect(authored.every(({ pose }) => art.known(pose))).toBe(true);
    if (CARD_DEFS[kind].damage) {
      const enemyHp = script.cues.filter((cue) => cue.type === 'hp').map((cue) => cue.enemy);
      const enemyHpChanges = enemyHp.filter((value, index) => index === 0 || value !== enemyHp[index - 1]);
      expect(enemyHpChanges.filter((value) => value === action.enemyHp)).toHaveLength(1);
    }
    if (kind === 'scarfBreak' || kind === 'shieldRush' || kind === 'shadowStep') expect(state.distance).toBe('close');
    if (kind === 'haftBrace') expect(analysePlan(state, { covers: [{ source: state.hand.find((uid) => battle.cards[uid].kind === 'cut'), zone: 4 }] }).cost).toBe(1);
    if (kind === 'hookBind') {
      const plan = { covers: [{ source: state.hand.find((uid) => battle.cards[uid].kind === 'cut'), zone: 4 }] };
      const without = { ...state, pilot: { ...state.pilot, opening: null } };
      expect(analysePlan(without, plan).parryChance[5]).toBeCloseTo(.35 + .10);
      expect(analysePlan(state, plan).parryChance[5]).toBeCloseTo(.35 + .10 + .20);
    }
  });

  it('does not count an unavailable condition or a single contact as two', async () => {
    const assets = await loadEncounter('ASH-E02', 'grave');
    const drill = { ...TECHNIQUE_DRILLS.hookReap, zones: [4] };
    const battle = createBattle(18, { fighter: 'liv', encounter: techniqueDrillEncounter(assets.encounter, drill),
      expeditionDeck: ['hookReap+', 'precise', 'cut', 'cut'], run: { techniqueIndex: 0 }, startDistance: 'close' });
    const { analysis, events } = commitTurn(battle, practicePlan(battle, 'hookReap'));
    expect(analysis.followup.possible).toBe(false);
    expect(events.some(({ type }) => type === 'followup')).toBe(false);
  });
});
