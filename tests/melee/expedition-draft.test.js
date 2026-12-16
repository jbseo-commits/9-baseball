// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import {
  DECK_LIMIT, chooseRunReward, chooseRunTree, createRun, finishRunStop, readDeckRun, rewardOptions,
  runBattleMods, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { DRAFT_VERSION } from '../../src/melee/campaign/expedition-draft.js';
import { FIGHTERS, analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { TUNING, deckEntryDef } from '../../src/melee/engine/content.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';

const victory = { player: { hp: 65 }, log: [] };
const handKinds = (state) => state.hand.map((uid) => state.cards[uid].kind);
const uid = (state, kind) => state.hand.find((card) => state.cards[card].kind === kind);

function gate(fighter, doctrine, seed = 1) {
  const run = createRun(fighter, seed, null, doctrine);
  const schedule = expeditionBattles(run.seed, run);
  return { run: chooseRunTree(finishRunStop(run, 0, schedule, victory), 0, 'left-fork'), schedule };
}

it('offers reproducible three-way drafts for each tree during each act', () => {
  for (const { id: fighter } of FIGHTERS) {
    for (const doctrine of doctrinesFor(fighter)) {
      const { run, schedule } = gate(fighter, doctrine.id);
      const stops = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      for (const index of stops) {
        const pending = { ...run, index };
        const picks = rewardOptions(pending, schedule[index]);
        expect(picks).toHaveLength(3);
        expect(new Set(picks.map(({ kind }) => kind)).size).toBe(3);
        expect(picks.every((pick) => deckEntryDef(pick.entry ?? pick.kind) && !pick.from)).toBe(true);
        expect(rewardOptions(pending, schedule[index])).toEqual(picks);
      }
      saveDeckRun(run);
      const restored = readDeckRun(fighter);
      expect(restored.draft).toBe(DRAFT_VERSION);
      const picks = rewardOptions(restored, schedule[0]);
      expect(picks[0].kind).toBe(doctrine.technique);
      expect(picks).toEqual(rewardOptions(run, schedule[0]));
      expect(picks.map(({ kind }) => kind)).toContain(DECK_CONCEPTS[doctrine.id].payoff);
      // Draft 4: the third gate offer is one of the fighter's own cards (a draft tactic or a 덱빌딩 깊이 card).
      expect(picks.filter(({ kind }) => deckEntryDef(kind).owner === fighter && !deckEntryDef(kind).concept
        && deckEntryDef(kind).role !== 'followup')).toHaveLength(1);
    }
  }
});

it('includes a different signature at a boss when the current signature is already owned', () => {
  const { run, schedule } = gate('hero', 'red-oath', 6);
  const boss = { ...run, draft: 2, index: 3, deck: [...run.deck, 'scarfBreak+'] };
  const offers = rewardOptions(boss, schedule[3]);
  expect(offers.map(({ kind }) => kind)).toContain('ironPoint');
  expect(offers.map(({ kind }) => kind)).not.toContain('scarfBreak');
  expect(offers.some(({ entry }) => entry?.endsWith('+'))).toBe(true);
});

it('lets the same seed and tree make different decks and actual opening hands', async () => {
  let comparison;
  for (let seed = 1; seed <= 32 && !comparison; seed++) {
    const { run, schedule } = gate('hero', 'red-oath', seed);
    const offer = rewardOptions(run, schedule[0])[1];
    const drafted = chooseRunReward(run, 0, schedule[0], offer);
    // the same stop skipped with a thinner deck (덜어내기 itself now waits for the camp before the boss)
    const skipped = chooseRunReward(run, 0, schedule[0], null);
    const refined = { ...skipped, deck: run.deck.filter((_, i) => i !== run.deck.indexOf('heavy')) };
    const stop = schedule[1];
    const { encounter } = await loadEncounter(stop.enemy, stop.region.backdrop);
    const enter = (candidate) => createBattle(stop.seed, { encounter, startDistance: stop.distance,
      expeditionDeck: candidate.deck, run: runBattleMods(candidate, stop) });
    const early = enter(drafted);
    if (!handKinds(early).includes(offer.kind)) continue;
    comparison = { run, schedule, drafted, refined, early, late: enter(refined), offer };
  }
  expect(comparison).toBeDefined();
  const { drafted, refined, early, late, schedule, run, offer } = comparison;
  expect(drafted.tree).toEqual(refined.tree);
  expect(drafted.index).toBe(refined.index);
  expect(early.intent).toEqual(late.intent);
  expect(handKinds(early).slice(0, 2)).toEqual([DECK_CONCEPTS['red-oath'].lead, schedule[1].openingCards[0]]);
  expect(handKinds(late).slice(0, 2)).toEqual(schedule[1].openingCards.slice(0, 2));
  expect(handKinds(late)).not.toContain(offer.kind);
  expect(drafted.deck).toHaveLength(refined.deck.length + 2);
  expect(chooseRunReward(drafted, 0, schedule[0], { rest: true })).toBe(drafted);
  expect(chooseRunReward(refined, 0, schedule[0], offer)).toBe(refined);
  expect(chooseRunReward(run, 0, schedule[0], { kind: 'fortuitous' })).toBe(run);
});

it('uses the single reward for a trained card or deck work and preserves old eligible offers', () => {
  const { run, schedule } = gate('hero', 'red-oath', 12);
  const pending = { ...run, draft: 2, index: 2, tree: ['left-fork', 'left-form'], deck: Array(DECK_LIMIT).fill('assist') };
  const picks = rewardOptions(pending, schedule[2]);
  const trained = picks.find(({ entry }) => entry?.endsWith('+'));
  expect(trained).toBeDefined();
  expect(chooseRunReward(pending, 2, schedule[2], trained)).toBe(pending);
  const swapped = chooseRunReward(pending, 2, schedule[2], { kind: trained.kind, replace: 0 });
  expect(swapped.deck[0]).toBe(trained.entry);
  expect(swapped.deck).toHaveLength(DECK_LIMIT);
  expect(chooseRunReward(swapped, 2, schedule[2], { upgrade: 1 })).toBe(swapped);
  const rested = chooseRunReward(pending, 2, schedule[2], { rest: true });
  expect(rested.hp).toBeGreaterThan(pending.hp);
  expect(rested.deck).toBe(pending.deck);
  expect(chooseRunReward(rested, 2, schedule[2], { ...trained, replace: 0 })).toBe(rested);
  const oldPending = { ...pending, draft: undefined };
  saveDeckRun(oldPending);
  const old = readDeckRun('hero');
  expect(old.draft).toBeUndefined();
  expect(rewardOptions(old, schedule[2]).every(({ from }) => !!from)).toBe(true);
  expect(runBattleMods(old, schedule[1]).openingCards).toEqual(schedule[1].openingCards);
});

function combat(deck, { distance = 'mid', targets = [4], shots = targets.map((zone) => ({ zone, weights: { [zone]: 1 } })),
  techniqueIndex, openingCards = deck.slice(0, 3), fighter = 'hero' } = {}) {
  const battle = createBattle(18, { fighter, startDistance: distance, expeditionDeck: deck, run: { openingCards, techniqueIndex } });
  battle.intent = { ...battle.intent, shots, retreat: false };
  battle.enemy.hp = 200;
  battle.enemy.maxHp = 200;
  return battle;
}

it('makes linked cards chain into actual upcoming draws, without duplicating a card identity', () => {
  const state = combat(['foldedRow', 'assist', 'stance', 'cut', 'heavy', 'laneProbe']);
  const covers = [{ source: uid(state, 'foldedRow'), zone: 4 }, { source: uid(state, 'assist'), zone: 7 }];
  const linked = commitTurn(state, { covers });
  expect(linked.analysis.connect).toBe(1);
  expect(linked.events).toContainEqual({ type: 'draftCombo', name: '되감는 가로막기', text: '다음 손패 준비' });
  expect(handKinds(linked.state)[0]).toBe('laneProbe');
  expect(new Set([...linked.state.deck, ...linked.state.discard, ...linked.state.hand]).size).toBe(6);
  expect(commitTurn(state, { covers: covers.slice(0, 1) }).events.some(({ type }) => type === 'draftCombo')).toBe(false);

  const pivot = combat(['pivotStep', 'assist', 'stance', 'cut', 'crossCut', 'laneProbe']);
  const next = commitTurn(pivot, { covers: [{ source: uid(pivot, 'pivotStep'), zone: 4 }, { source: uid(pivot, 'assist'), zone: 5 }] });
  expect(handKinds(next.state)[0]).toBe('crossCut');
});

it('rewards movement and punishes a failed attempt according to the actual result', () => {
  const cards = ['precise', 'laneProbe', 'advanceWedge', 'cut', 'precise', 'heavy'];
  const state = combat(cards);
  const plan = { covers: [{ source: uid(state, 'precise'), zone: 4 }, { source: uid(state, 'laneProbe'), zone: 4 }],
    mods: [uid(state, 'advanceWedge')], move: true };
  state.energy = 4;
  const advanced = commitTurn(state, plan);
  expect(advanced.state.distance).toBe('close');
  expect(advanced.state.energy).toBe(TUNING.energy + 1);
  expect(handKinds(advanced.state)[0]).toBe('precise');
  const missed = commitTurn(state, { ...plan, covers: plan.covers.map((cover) => ({ ...cover, zone: 1 })) });
  expect(missed.state.distance).toBe('mid');
  expect(missed.events.some(({ type }) => type === 'draftCombo')).toBe(false);
});

it('distinguishes two defended zones, partial pierce and a connected counter', () => {
  const brace = combat(['overlapBrace', 'assist', 'heavy', 'cut'], { targets: [4, 5] });
  const covers = [{ source: uid(brace, 'overlapBrace'), zone: 4 }];
  expect(commitTurn(brace, { covers }).state.pilot.techWard).toBe(4);
  const single = combat(['overlapBrace', 'assist', 'heavy', 'cut'], { targets: [4, 4] });
  expect(commitTurn(single, { covers }).state.pilot.techWard).toBeUndefined();

  const pierce = combat(['sleeveSeal', 'assist', 'heavy', 'cut'], { shots: [{ zone: 4, red: 4, weights: { 4: 1 } }] });
  const guarded = commitTurn(pierce, { covers: [{ source: uid(pierce, 'sleeveSeal'), zone: 4 }] });
  expect(guarded.state.energy).toBe(TUNING.energy + 1);

  const counter = combat(['precise', 'assist', 'crossCut', 'wide']);
  const plan = { covers: [{ source: uid(counter, 'precise'), zone: 4 }, { source: uid(counter, 'assist'), zone: 5 }],
    mods: [uid(counter, 'crossCut')] };
  expect(analysePlan(counter, plan).counterBonus).toBe(11);
  expect(analysePlan(counter, { ...plan, covers: plan.covers.slice(0, 1) }).counterBonus).toBe(0);
});

it('converts a resolved follow-up into next turn coverage and trains the combo card', () => {
  const deck = ['ironPoint+', 'precise', 'lastWord+', 'wide', 'heavy', 'cut', 'stance'];
  const state = combat(deck, { techniqueIndex: 0, distance: 'close', openingCards: ['precise', 'lastWord', 'wide'] });
  const result = commitTurn(state, { covers: [{ source: uid(state, 'precise'), zone: 4 }],
    followup: state.pilot.technique, mods: [uid(state, 'lastWord')] });
  expect(result.analysis.cost).toBe(1);
  expect(result.events.some(({ type }) => type === 'followup')).toBe(true);
  expect(handKinds(result.state)[0]).toBe('cut');
});

it('lets drafted energy and preparation complement a learned technique instead of canceling out', () => {
  const deck = ['scarfBreak+', 'precise', 'laneProbe', 'advanceWedge', 'redLine', 'precise', 'cut'];
  const base = combat(deck, { techniqueIndex: 0, openingCards: ['precise', 'laneProbe', 'advanceWedge'] });
  const plan = {
    covers: [{ source: uid(base, 'precise'), zone: 4 }, { source: uid(base, 'laneProbe'), zone: 4 }],
    followup: base.pilot.technique, mods: [uid(base, 'advanceWedge')],
  };
  const tech = { signature: 'scarfBreak', support: 'redLine' };
  const breath = commitTurn({ ...base, pilot: { ...base.pilot, tech: { ...tech, relay: 'breath' } } }, plan);
  expect(breath.state.energy).toBe(TUNING.energy + 2);
  const prepare = commitTurn({ ...base, pilot: { ...base.pilot, tech: { ...tech, relay: 'prepare' } } }, plan);
  expect(prepare.analysis.valid).toBe(true);
  expect(handKinds(prepare.state).slice(0, 2)).toEqual(['redLine', 'precise']);
  expect(new Set(prepare.state.hand).size).toBe(3);
  expect(prepare.state.fatigue.count).toBe(0);
});

it('reserves a real strike from the draw pile only when the linked row intercepted a shot', () => {
  const state = combat(['slashRelay', 'assist', 'stance', 'cut', 'heavy', 'quickCut']);
  const covers = [{ source: uid(state, 'slashRelay'), zone: 4 }, { source: uid(state, 'assist'), zone: 7 }];
  const linked = commitTurn(state, { covers });
  expect(linked.analysis.cost).toBe(3);
  expect(linked.events).toContainEqual({ type: 'draftCombo', name: '칼길 열기', text: '다음 손패 준비' });
  expect(handKinds(linked.state)[0]).toBe('quickCut');
  expect(commitTurn(state, { covers: covers.slice(0, 1) }).events.some(e => e.type === 'draftCombo')).toBe(false);
  const miss = combat(['slashRelay', 'assist', 'stance', 'cut', 'heavy', 'quickCut'], { targets: [0] });
  expect(commitTurn(miss, { covers }).events.some(e => e.type === 'draftCombo')).toBe(false);
});

it('pays one energy from a ranged parry inside the new cross guard only', () => {
  const act = (distance, centre = 3) => {
    const state = combat(['crossCurrent', 'precise', 'stance', 'cut', 'heavy', 'quickCut'], { distance });
    return commitTurn(state, { covers: [{ source: uid(state, 'crossCurrent'), zone: centre }, { source: uid(state, 'precise'), zone: 4 }] });
  };
  expect(act('mid').events.some(e => e.type === 'draftCombo' && e.name === '되받는 십자')).toBe(true);
  expect(act('mid').state.energy).toBe(TUNING.energy + 1);
  expect(act('mid', 4).events.some(e => e.type === 'draftCombo')).toBe(false);
  expect(act('mid', 0).events.some(e => e.type === 'draftCombo')).toBe(false);
  expect(act('close').events.some(e => e.type === 'draftCombo')).toBe(false);
});
