// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { doctrineFor, doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { chooseRunReward, createRun, readDeckRun, rewardOptions, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { FIGHTERS, analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { CARD_DEFS, TUNING, deckEntryKind, forecastDamage } from '../../src/melee/engine/content.js';
import { conceptModCost, conceptStatus } from '../../src/melee/engine/concept-play.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';

const ids = Object.keys(DECK_CONCEPTS);
const normal = (zone) => ({ zone, weights: { [zone]: 1 } });
const red = (zone) => ({ ...normal(zone), red: zone });
const cardId = (state, kind) => state.hand.find((uid) => state.cards[uid].kind === kind);
const place = (state, [kind, zone]) => ({ source: cardId(state, kind), zone });
const aim = (state, shots) => ({ ...state, intent: { ...state.intent, shots, retreat: false } });

function ready({ fighter = 'hero', distance = 'mid', first, second, rest = [], technique, encounter }) {
  // Two ordered fixture hands. The battle is responsible for spending, drawing and resolving them.
  const deck = [...first, ...second, ...rest, ...(technique ? [technique] : [])];
  const state = createBattle(6, { fighter, startDistance: distance, encounter, expeditionDeck: deck,
    run: { openingCards: first.map(deckEntryKind), techniqueIndex: technique ? deck.length - 1 : undefined } });
  state.hand = first.map((_, index) => `c${index + 1}`);
  state.deck = [...second, ...rest].map((_, index) => `c${first.length + index + 1}`);
  state.enemy.hp = state.enemy.maxHp = 220;
  return state;
}

const act = (state, shots, { covers: cards = [], mods = [], ...plan } = {}) => {
  const { state: next, analysis, events } = commitTurn(aim(state, shots), {
    ...plan, covers: cards.map((entry) => place(state, entry)), mods: mods.map((kind) => cardId(state, kind)),
  });
  return { next, analysis, events };
};

function armed(state, id) {
  expect(Object.hasOwn(state.pilot.conceptMarks ?? {}, id)).toBe(true);
}

function spent(state, id) {
  expect(Object.hasOwn(state.pilot.conceptMarks ?? {}, id)).toBe(false);
}

describe('ten draftable concepts', () => {
  it('seeds all ten decks with a starter and presents the payoff as a choice with the signature', () => {
    expect(ids).toHaveLength(10);
    for (const { id: fighter } of FIGHTERS) {
      for (const doctrine of doctrinesFor(fighter)) {
        const concept = DECK_CONCEPTS[doctrine.id];
        const run = createRun(fighter, 19, null, doctrine.id);
        const stops = expeditionBattles(run.seed, run);
        expect(run.deck).toHaveLength(10);
        expect(run.deck.filter((kind) => kind === concept.lead)).toHaveLength(1);
        expect(run.deck).not.toContain(concept.payoff);
        const picks = rewardOptions({ ...run, draft: 2, pending: true }, stops[0]);
        expect(picks.map(({ kind }) => kind)).toEqual([doctrine.technique, concept.payoff, expect.any(String)]);
        expect(new Set(concept.support).size).toBe(3);
        expect(concept.support).toContain(picks[2].kind);
      }
    }
  });

  it('preserves a v1 pending draft and its exact old pool without the v2 starter', () => {
    const doctrine = doctrineFor('hero', 'red-oath');
    const run = { ...createRun('hero', 2, null, doctrine.id), draft: 1, deck: doctrine.deck, pending: true, tree: ['left-fork'] };
    const stops = expeditionBattles(run.seed, run);
    saveDeckRun(run);
    const saved = readDeckRun('hero');
    expect(saved.draft).toBe(1);
    expect(saved.deck).toEqual(doctrine.deck);
    expect(rewardOptions(saved, stops[0])).toEqual([{ kind: 'scarfBreak' }, { kind: 'advanceWedge' }, { kind: 'overlapBrace' }]);
  });

  it('allows a deck to pivot and bases its next signature on the two cards actually invested', () => {
    const run = createRun('liv', 20, null, 'hinge-hook');
    const stops = expeditionBattles(run.seed, run);
    const checkpoint = { ...run, index: 1, pending: true, tree: ['left-fork', 'left-form'] };
    const side = rewardOptions(checkpoint, stops[1]).find(({ kind }) => kind === 'rootCross');
    expect(side).toBeTruthy();
    const acquired = chooseRunReward(checkpoint, 1, stops[1], side);
    expect(acquired.deck).toContain('rootCross');
    const pivoted = { ...acquired, pending: true, deck: [...acquired.deck, 'lowReap'] };
    expect(rewardOptions(pivoted, stops[2]).map(({ kind }) => kind)).toContain('hookReap');
    expect(acquired.doctrine).toBe('hinge-hook');
  });
});

describe('setups carry to a legal future hand and are spent on the advertised action', () => {
  it('queues the earned payoff from the draw pile without adding a card to the hand', () => {
    const state = ready({ fighter: 'sera', first: ['ribbedWall', 'stance', 'wide'],
      second: ['stance', 'wide', 'precise'], rest: ['whiteGate', 'assist'] });
    const caught = act(state, [normal(3), normal(5)], { covers: [['ribbedWall', 4]] });
    armed(caught.next, 'ossuary-wall');
    expect(caught.next.hand.map((uid) => caught.next.cards[uid].kind)).toEqual(['whiteGate', 'stance', 'wide']);
    expect(caught.next.deck.map((uid) => caught.next.cards[uid].kind)).toEqual(['precise', 'assist']);
  });

  it('turns a clean parry approach into a closer guard and next-turn energy', () => {
    const state = ready({ first: ['precise+', 'redFlank', 'assist'], second: ['redPursuit', 'assist', 'wide'], rest: ['precise', 'stance', 'cut'] });
    const plan = { covers: [['precise', 4], ['redFlank', 4]], move: true };
    const miss = act(state, [normal(1)], plan);
    spent(miss.next, 'red-oath');
    const advance = act(state, [normal(4)], plan);
    armed(advance.next, 'red-oath');
    const payoff = act(advance.next, [normal(4)], { covers: [['redPursuit', 4]] });
    spent(payoff.next, 'red-oath');
    expect(payoff.next.energy).toBe(TUNING.energy + 1);
    expect(payoff.next.cards[payoff.next.hand[0]].kind).toBe('precise');
  });

  it('marks the exact body zone, including zero, and distinguishes a different precise parry', () => {
    const state = ready({ distance: 'close', first: ['precise+', 'ironMark', 'wide'], second: ['ironSting', 'precise+', 'stance'] });
    const built = act(state, [normal(0)], { covers: [['precise', 0]], mods: ['ironMark'] });
    expect(conceptStatus(built.next)).toEqual([{ marker: '철침점', zone: 0 }]);
    const same = act(built.next, [normal(0)], { covers: [['precise', 0]], mods: ['ironSting'] });
    const different = act(built.next, [normal(1)], { covers: [['precise', 1]], mods: ['ironSting'] });
    expect(same.analysis.preciseBonus - different.analysis.preciseBonus).toBe(12);
    expect(different.next.pilot.conceptMarks['iron-point']).toBe(0);
    spent(same.next, 'iron-point');
  });

  it('builds heat with a close guard, discounts the payoff and spends it on a parry', () => {
    const state = ready({ fighter: 'karna', distance: 'close', first: ['kilnBank', 'cut', 'assist'], second: ['precise', 'cinderHammer', 'heavy'] });
    const built = act(state, [red(4)], { covers: [['cut', 4]], mods: ['kilnBank'] });
    armed(built.next, 'ember-hew');
    expect(conceptModCost(built.next, CARD_DEFS.cinderHammer)).toBe(1);
    const payoff = act(built.next, [normal(4)], { covers: [['precise', 4]], mods: ['cinderHammer'] });
    expect(payoff.analysis.cost).toBe(2);
    expect(payoff.analysis.counterBonus).toBe(14);
    spent(payoff.next, 'ember-hew');
  });

  it('uses high and midline coverage to line up a cheaper cross guard', () => {
    const state = ready({ fighter: 'karna', first: ['ashCatch', 'stance', 'assist'], second: ['haftWeave', 'assist', 'wide'], rest: ['cut', 'heavy', 'precise'] });
    const built = act(state, [normal(1), normal(4)], { covers: [['ashCatch', 4]] });
    armed(built.next, 'haft-brace');
    const payoff = act(built.next, [normal(4)], { covers: [['haftWeave', 4], ['assist', 5]] });
    spent(payoff.next, 'haft-brace');
    const first = payoff.next.cards[payoff.next.hand[0]].kind;
    expect(first).toBe('cut');
    expect(analysePlan(payoff.next, { covers: [{ source: cardId(payoff.next, 'cut'), zone: 4 }] }).cost).toBe(1);
  });

  it('builds a wall from a volley on one row and turns the next defended row into protection', () => {
    const state = ready({ fighter: 'sera', first: ['ribbedWall', 'cut', 'assist'], second: ['whiteGate', 'stance', 'precise'] });
    const built = act(state, [normal(3), normal(5)], { covers: [['ribbedWall', 4]] });
    armed(built.next, 'ossuary-wall');
    const payoff = act(built.next, [normal(4)], { covers: [['whiteGate', 4]] });
    expect(payoff.next.pilot.techWard).toBe(8);
    spent(payoff.next, 'ossuary-wall');
  });

  it('consumes a two-contact setup only on a successful two-distance advance', () => {
    const state = ready({ fighter: 'sera', distance: 'far', first: ['marshalGuard', 'assist', 'wide'], second: ['marshalRush', 'stance', 'precise'] });
    const result = act(state, [normal(3), normal(5)], { covers: [['marshalGuard', 4]] });
    armed(result.next, 'shield-march');
    const fail = act(result.next, [normal(1)], { covers: [['precise', 4]], mods: ['marshalRush'], move: true });
    armed(fail.next, 'shield-march');
    const success = act(result.next, [normal(4)], { covers: [['precise', 4]], mods: ['marshalRush'], move: true });
    expect(success.next.distance).toBe('close');
    spent(success.next, 'shield-march');
    const marching = act({ ...result.next, distance: 'mid' }, [normal(4)], { covers: [['precise', 4]], mods: ['marshalRush'], move: true });
    expect(marching.next.distance).toBe('close');
    expect(marching.next.energy).toBe(TUNING.energy + 1);
    spent(marching.next, 'shield-march');
  });

  it('turns adjacent cover positions into two different prepared cards', () => {
    const state = ready({ fighter: 'ines', first: ['threadBind', 'assist', 'cut'], second: ['threadPivot', 'precise', 'assist'],
      rest: ['wide', 'stance', 'shadowFury', 'threadGuard'] });
    const built = act(state, [normal(4)], { covers: [['threadBind', 4], ['assist', 5]] });
    armed(built.next, 'veil-knives');
    const payoff = act(built.next, [normal(4)], { covers: [['precise', 4], ['assist', 5]], mods: ['threadPivot'] });
    expect(payoff.next.hand.slice(0, 2).map((uid) => payoff.next.cards[uid].kind)).toEqual(['threadGuard', 'stance']);
    spent(payoff.next, 'veil-knives');
  });

  it('carries a real floor evade into a precise counter at another distance', async () => {
    const { encounter } = await loadEncounter('SCRIPT-N01', 'high');
    const state = ready({ fighter: 'ines', encounter, distance: 'far', first: ['shadowMark', 'assist', 'cut'],
      second: ['shadowFury', 'precise', 'assist'] });
    const built = act(state, [{ ...normal(6), ground: true }], { evade: true, mods: ['shadowMark'] });
    armed(built.next, 'shadow-trail');
    const payoff = act(built.next, [normal(4)], { covers: [['precise', 4]], mods: ['shadowFury'] });
    expect(payoff.analysis.preciseBonus).toBe(11);
    spent(payoff.next, 'shadow-trail');
  });

  it('converts a vertical brace into damage only when the drafted follow-up actually lands', () => {
    const state = ready({ fighter: 'liv', distance: 'close', technique: 'hookReap', first: ['rootCross', 'assist', 'stance'],
      second: ['precise', 'wide', 'assist'], rest: ['lowReap', 'cut'] });
    const built = act(state, [normal(1), normal(4)], { covers: [['rootCross', 4]] });
    armed(built.next, 'thorn-reap');
    expect(built.next.hand.map((uid) => built.next.cards[uid].kind)).toEqual(['lowReap', 'cut', 'precise']);
    const followup = built.next.pilot.technique;
    const covers = [['precise', 4], ['cut', 4]];
    const basePlan = { covers: covers.map((entry) => place(built.next, entry)), followup };
    const base = analysePlan(aim(built.next, [normal(4)]), basePlan);
    expect(base.cost).toBe(TUNING.energy + 1);
    expect(base.followup.possible).toBe(false);
    const miss = act(built.next, [normal(0)], { covers, mods: ['lowReap'], followup });
    armed(miss.next, 'thorn-reap');
    const payoff = act(built.next, [normal(4)], { covers, mods: ['lowReap'], followup });
    expect(payoff.analysis.cost).toBe(TUNING.energy);
    expect(payoff.analysis.followup.possible).toBe(true);
    expect(payoff.events.find(({ type }) => type === 'followup')?.enemyDamage).toBe(24);
    spent(payoff.next, 'thorn-reap');
  });

  it('shows the bonus on the actual guard that mitigates the first piercing shot', () => {
    const state = ready({ fighter: 'liv', first: ['latchCenter', 'precise+', 'cut'], second: ['hingeRing', 'assist', 'wide'] });
    const built = act(state, [normal(4)], { covers: [['precise', 4], ['latchCenter', 4]] });
    armed(built.next, 'hinge-hook');
    const payoff = act(built.next, [red(3), red(5)], { covers: [['hingeRing', 4]] });
    expect(payoff.analysis.shots.map(({ conceptPierce }) => conceptPierce ?? 0)).toEqual([5, 0]);
    expect(payoff.events.filter(({ type }) => type === 'shot').map(({ playerDamage }) => playerDamage))
      .toEqual(payoff.analysis.shots.map((shot) => forecastDamage(built.next, shot)));
    spent(payoff.next, 'hinge-hook');
  });
});
