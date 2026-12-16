// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import {
  chooseRunReward, chooseRunTree, createRun, DECK_LIMIT, failRun, finishRunStop,
  nextFieldPreparation, readDeckRun, rewardOptions, rewardPaths, runBattleMods, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { fieldBriefing } from '../../src/melee/campaign/field-preparation.js';
import { FIGHTER_DRAFT_CARDS } from '../../src/melee/engine/draft-cards.js';
import { FIGHTERS, RUN_TUNING, TUNING, analysePlan, createBattle, commitTurn } from '../../src/melee/engine/index.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { deckEntryKind } from '../../src/melee/engine/content.js';
import { compileTurn, STATE_CUES } from '../../src/melee/stage/timeline.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';

const won = { player: { hp: 64 }, log: [] };

it('restores HP only for a legal first camp synergy trade, without trusting a supplied lane', () => {
  const { route, reward } = gate('liv', 'thorn-reap', 3);
  const run = chooseRunReward(reward, 0, route[0], rewardOptions(reward, route[0])[0]);
  const pending = { ...finishRunStop(run, 1, route, won), relicPending: false };
  const camp = chooseRunTree(pending, 1, runTreeOffers(pending)[0].id);
  const [build, other] = rewardOptions(camp, route[1]);
  const pick = (choice, hp = 64) => chooseRunReward({ ...camp, hp }, 1, route[1], choice);
  expect(pick(build).hp).toBe(64);
  expect(pick({ ...other, lane: 'build', replace: 0 }).hp).toBe(64);
  expect(pick({ ...build, replace: 99 }).hp).toBe(64);
  const trade = { ...build, replace: 0 };
  expect(pick(trade, 95).hp).toBe(100);
  const after = pick(trade);
  expect(after.hp).toBe(64 + RUN_TUNING.tradeHeal);
  expect(after.deck[0]).toBe(build.kind);
  expect(chooseRunReward(after, 1, route[1], trade)).toBe(after);
});
const shot = (zone, extra = {}) => ({ zone, weights: { [zone]: 1 }, ...extra });

// These rules belong to draft 3 (field preparation without the 덱빌딩 깊이 pool). Draft 4 keeps them for older
// saves and has its own tests in deck-depth.test.js.
function gate(fighter, doctrine, seed) {
  const run = { ...createRun(fighter, seed, null, doctrine), draft: 3 };
  const route = expeditionBattles(run.seed, run);
  const reward = chooseRunTree(finishRunStop(run, 0, route, won), 0, 'left-fork');
  return { route, reward };
}

it('banks the same single reward as a temporary opening or a permanent card for every fighter and both starters', async () => {
  for (const { id } of FIGHTERS) {
    for (const doctrine of doctrinesFor(id)) {
      const { route, reward } = gate(id, doctrine.id, 7);
      const permanent = rewardOptions(reward, route[0]).find(({ lane }) => lane === 'tactic');
      expect(FIGHTER_DRAFT_CARDS[permanent.kind].owner).toBe(id);
      const draft = chooseRunReward(reward, 0, route[0], permanent);
      const prep = chooseRunReward(reward, 0, route[0], { field: true });
      const stop = route[1];
      expect(nextFieldPreparation(reward)).toEqual(fieldBriefing(stop));
      expect(rewardPaths(reward, route[0])).toContain('field');
      expect(draft.deck).toContain(permanent.kind);
      expect(draft.fieldPrep).toBeUndefined();
      expect(prep.deck).toBe(reward.deck);
      expect(prep.index).toBe(draft.index);
      expect(chooseRunReward(prep, 0, route[0], permanent)).toBe(prep);
      expect(chooseRunReward(draft, 0, route[0], { field: true })).toBe(draft);
      saveDeckRun(prep);
      const saved = readDeckRun(id);
      const { encounter } = await loadEncounter(stop.enemy, stop.region.backdrop);
      const enter = (run) => createBattle(stop.seed, { fighter: id, encounter, startDistance: stop.distance,
        expeditionDeck: run.deck, run: runBattleMods(run, stop) });
      const combat = enter(saved);
      expect(combat.hand).toHaveLength(TUNING.handSize);
      expect(combat.cards[combat.hand[0]]).toMatchObject({ loan: true, plus: true });
      expect(Object.values(enter(draft).cards).some(({ loan }) => loan)).toBe(false);
      expect(enter(saved).hand).toEqual(combat.hand);
      const result = finishRunStop(saved, 1, route, won);
      expect(result.fieldPrep).toBeUndefined();
      expect(finishRunStop(result, 1, route, won)).toBe(result);
      expect(failRun(saved, 1).fieldPrep).toBeUndefined();
      expect(result.deck).toEqual(reward.deck);
    }
  }
});

it('does not take a permanent slot or move the equipped copy when the deck is full', () => {
  const { route, reward } = gate('hero', 'red-oath', 1);
  const full = { ...reward, deck: [...Array(DECK_LIMIT - 2).fill('wide+'), 'scarfBreak', 'scarfBreak+'], technique: DECK_LIMIT - 1 };
  const prep = chooseRunReward(full, 0, route[0], { field: true });
  const mods = runBattleMods(prep, route[1]);
  const state = createBattle(route[1].seed, { fighter: 'hero', expeditionDeck: prep.deck, run: mods });
  expect(prep.deck).toBe(full.deck);
  expect(state.cards[state.pilot.technique]).toMatchObject({ kind: 'scarfBreak', plus: true });
  expect(state.hand[0]).toBe('field-preparation');
  expect(Object.keys(state.cards)).toHaveLength(DECK_LIMIT + 1);
  expect(state.deck).not.toContain(state.pilot.technique);
  expect(nextFieldPreparation({ ...full, index: route.length - 1 })).toBeNull();
  expect(chooseRunReward({ ...full, index: route.length - 1 }, route.length - 1, route.at(-1), { field: true }).pending).toBe(true);
});

it('keeps the three earlier reward rules and protects a saved reward from a stale or old-version loan', () => {
  const { route, reward } = gate('hero', 'red-oath', 2);
  for (const draft of [undefined, 1, 2]) {
    const pending = { ...reward, draft };
    const offers = rewardOptions(pending, route[0]);
    expect(offers.every((pick) => !pick.lane)).toBe(true);
    expect(rewardPaths(pending, route[0])).not.toContain('field');
    expect(chooseRunReward(pending, 0, route[0], { field: true })).toBe(pending);
    saveDeckRun({ ...pending, fieldPrep: true });
    const saved = readDeckRun('hero');
    expect(saved.draft).toBe(draft);
    expect(saved.fieldPrep).toBeUndefined();
    expect(rewardOptions(saved, route[0])).toEqual(offers);
  }
  saveDeckRun({ ...reward, fieldPrep: true });
  expect(readDeckRun('hero').fieldPrep).toBeUndefined();
});

it('gives each fighter two obtainable tactics across seeds and lets blind investment shift to the other doctrine', () => {
  for (const { id } of FIGHTERS) {
    const [a, b] = doctrinesFor(id);
    const specialities = new Set();
    for (let seed = 1; seed <= 16; seed++) {
      const { route, reward } = gate(id, a.id, seed);
      specialities.add(rewardOptions(reward, route[0])[2].kind);
      const side = DECK_CONCEPTS[b.id];
      const shifted = { ...reward, index: 5, deck: [...reward.deck, side.lead, side.payoff] };
      const offers = rewardOptions(shifted, route[5]);
      expect(offers[0]).toMatchObject({ kind: b.technique, lane: 'build' });
      expect(new Set(offers.map(({ kind }) => kind)).size).toBe(3);
    }
    expect([...specialities].sort()).toEqual(Object.entries(FIGHTER_DRAFT_CARDS).filter(([, card]) => card.owner === id).map(([kind]) => kind).sort());
  }
});

function combat(fighter, first, { distance = 'mid', targets = [shot(4)], technique, encounter, seed = 18 } = {}) {
  const deck = [...first, 'wide', 'heavy', 'assist', ...(technique ? [technique] : [])];
  const state = createBattle(seed, { fighter, startDistance: distance, encounter, expeditionDeck: deck,
    run: { openingCards: first.map(deckEntryKind), techniqueIndex: technique ? deck.length - 1 : undefined } });
  state.intent = { ...state.intent, shots: targets, retreat: false };
  state.enemy.hp = state.enemy.maxHp = 220;
  return state;
}

const uid = (state, kind) => state.hand.find((id) => state.cards[id].kind === kind);
const at = (state, kind, zone) => ({ source: uid(state, kind), zone });
const paid = ({ events }, name) => events.find((event) => event.type === 'draftCombo' && event.name === name)?.text;

function expectTacticContact({ events }, name, shot) {
  const replay = compileTurn(events);
  const contact = replay.cues.find((cue) => cue.type === 'contact' && cue.shot === shot);
  expect(events).toContainEqual(expect.objectContaining({ type: 'draftCombo', name, shot }));
  expect(replay.cues.filter(({ type }) => type === 'draftContact')).toEqual([
    expect.objectContaining({ shot, zone: contact.zone, t: contact.t }),
  ]);
  expect(STATE_CUES.has('draftContact')).toBe(false);
  const reduced = compileTurn(events, { reducedMotion: true });
  expect(reduced.cues.some(({ type }) => type === 'draftContact')).toBe(false);
  expect(reduced.cues).toContainEqual(expect.objectContaining({ type: 'label', text: expect.stringContaining(name) }));
  const ordinary = events.map((event) => event.type === 'draftCombo'
    ? { type: event.type, text: event.text, name: event.name } : event);
  expect({ ...replay, cues: replay.cues.filter(({ type }) => type !== 'draftContact') }).toEqual(compileTurn(ordinary));
}

it('turns the two swordsman tactics into cheaper guards or protection', () => {
  const pursuit = combat('hero', ['precise', 'pursuitBeat', 'stance']);
  const plan = { covers: [at(pursuit, 'precise', 4), at(pursuit, 'pursuitBeat', 4)], move: true };
  const stepped = commitTurn(pursuit, plan);
  expect(stepped.state.distance).toBe('close');
  expect(paid(stepped, '추격의 박자')).toBe('다음 턴 첫 한 부위 가드 기력 −1');
  expect(analysePlan(stepped.state, { covers: [] }).guardDiscounts.point).toBe(1);
  expect(commitTurn(stepped.state, { covers: [] }).state.pilot.draftDiscounts).toBeUndefined();
  const steel = combat('hero', ['precise', 'midnightSteel', 'stance'], { distance: 'close' });
  const raised = commitTurn(steel, { covers: [at(steel, 'precise', 4)], mods: [uid(steel, 'midnightSteel')] });
  expect(raised.state.pilot.techWard).toBe(6);
  expectTacticContact(raised, '철야의 벼림', 0);
});

it('lets Karna turn broad coverage into a heavy hand or a close guard into energy', () => {
  const frame = combat('karna', ['forgeFrame', 'precise', 'assist'], { targets: [shot(1), shot(1), shot(4)] });
  const f = commitTurn(frame, { covers: [at(frame, 'forgeFrame', 4)] });
  expect(f.state.cards[f.state.hand[0]].kind).toBe('heavy');
  expect(paid(f, '화덕의 받침')).toBe('다음 손패 준비');
  expectTacticContact(f, '화덕의 받침', 2);
  const coals = Array.from({ length: 8 }, (_, seed) => {
    const state = combat('karna', ['assist', 'coalPocket', 'cut'], { distance: 'close', seed });
    return commitTurn(state, { covers: [at(state, 'assist', 4)], mods: [uid(state, 'coalPocket')] });
  }).find((result) => result.events.some((event) => event.type === 'shot' && event.kind === 'guard'));
  expect(coals.state.energy).toBe(TUNING.energy + 1);
});

it('threads Sera’s row defense into light guards and her piercing defense into a cheaper row', () => {
  const row = combat('sera', ['wallFoot', 'precise', 'stance'], { targets: [shot(3), shot(5)] });
  const braced = commitTurn(row, { covers: [at(row, 'wallFoot', 4)] });
  expect(braced.state.cards[braced.state.hand[0]].kind).toBe('assist');
  expectTacticContact(braced, '성벽의 버팀돌', 1);
  const rivet = combat('sera', ['rivetShield', 'precise', 'stance'], { targets: [shot(4, { red: 4 })] });
  expect(paid(commitTurn(rivet, { covers: [at(rivet, 'rivetShield', 4)] }), '쐐기 박기')).toBe('다음 턴 첫 가로 가드 기력 −1');
});

it('gives Ines a connected tempo or protection after a real evade', async () => {
  const angle = combat('ines', ['cornerStitch', 'precise', 'assist']);
  const linked = commitTurn(angle, { covers: [at(angle, 'precise', 4), at(angle, 'cornerStitch', 4), at(angle, 'assist', 5)] });
  expect(paid(linked, '모서리 꿰기')).toBe('다음 턴 첫 한 부위 가드 기력 −1');
  expectTacticContact(linked, '모서리 꿰기', 0);
  const { encounter } = await loadEncounter('TIDE-N03', 'grave');
  const exit = combat('ines', ['quietExit', 'precise', 'assist'], { encounter, targets: [shot(6, { ground: true })] });
  expect(paid(commitTurn(exit, { evade: true, mods: [uid(exit, 'quietExit')] }), '재 위의 발끝')).toBe('다음 턴 첫 피격 피해 −6');
});

it('rewards Liv for a real cross-centre parry or for landing a reserved hook technique', () => {
  const lever = combat('liv', ['leverGuard', 'precise', 'assist']);
  const braced = commitTurn(lever, { covers: [at(lever, 'precise', 4), at(lever, 'leverGuard', 4)] });
  expect(braced.state.energy).toBe(TUNING.energy + 1);
  expectTacticContact(braced, '지렛대 받기', 0);
  const hook = combat('liv', ['resetHook', 'precise+', 'cut'], { technique: 'hookBind+', targets: [shot(4)] });
  const caught = commitTurn(hook, { covers: [at(hook, 'precise', 4), at(hook, 'cut', 4)],
    mods: [uid(hook, 'resetHook')], followup: hook.pilot.technique });
  expect(paid(caught, '갈고리 거두기')).toBe('다음 턴 첫 십자 가드 기력 −1');
});

it('does not show a tactic accent when coverage or the next card needed for payment is missing', () => {
  const row = combat('sera', ['wallFoot', 'precise', 'stance'], { targets: [shot(3), shot(7)] });
  const cover = { covers: [at(row, 'wallFoot', 4)] };
  const miss = commitTurn(row, cover);
  expect(miss.events.some(({ type }) => type === 'draftCombo')).toBe(false);
  expect(compileTurn(miss.events).cues.some(({ type }) => type === 'draftContact')).toBe(false);

  row.intent.shots = [shot(3), shot(5)];
  row.deck = row.deck.filter((id) => row.cards[id].kind !== 'assist');
  const dry = commitTurn(row, cover);
  expect(dry.events.filter(({ type }) => type === 'shot').every(({ kind }) => kind !== 'hit')).toBe(true);
  expect(dry.events.some(({ type }) => type === 'draftCombo')).toBe(false);
  expect(compileTurn(dry.events).cues.some(({ type }) => type === 'draftContact')).toBe(false);
});
