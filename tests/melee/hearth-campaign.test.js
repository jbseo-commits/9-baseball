// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { routeWhisper } from '../../src/melee/campaign/bonds.js';
import { cutKey } from '../../src/melee/campaign/world-lore.js';
import {
  createRun, failRun, finishRunStop, readDeckRun, rewardOptions, runBattleMods, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { stopCut } from '../../src/melee/campaign/world-lore.js';
import {
  foeName, hearthEntry, memoryCut, nextPage, readHearth, saveHearth, selectPromise, settleHearth, welcome,
} from '../../src/melee/campaign/hearth.js';
import { commitTurn, createBattle } from '../../src/melee/engine/battle.js';
import { ZONES } from '../../src/melee/engine/zones.js';

const deck = (fighter = 'hero') => createRun(fighter, 18, null, fighter === 'hero' ? 'red-oath' : 'thorn-reap');
const road = expeditionBattles(18);
const remembered = (...kept) => ({ returns: 1, kept, last: null });
const noClears = { acts: 0, clears: 0 };

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

it('offers all three chapters before revisiting a missed branch, then stops offering letters', () => {
  const kept = [];
  for (const id of ['passage', 'signal', 'ember', 'shelter', 'bolt', 'whole']) {
    for (const fighter of ['hero', 'liv']) {
      const page = nextPage(kept, fighter);
      expect(page.other).toBe(kept.length >= 3);
      expect(page.choices).toHaveLength(page.other ? 1 : 2);
      expect(page.choices.map(c => c.id)).toContain(id);
      expect(page.choices.some(c => kept.includes(c.id))).toBe(false);
    }
    expect(hearthEntry(id, 'hero').letter).not.toBe(hearthEntry(id, 'liv').letter);
    kept.push(id);
  }
  expect(nextPage(kept, 'hero')).toBeNull();
  expect(nextPage([], 'sera')).toBeNull();
});

it('round-trips a gate promise and its first-stop fulfilment without changing combat or rewards', () => {
  const memory = remembered();
  const fresh = deck();
  expect(selectPromise(fresh, memory, 'ember')).toBe(fresh);
  const before = selectPromise(fresh, memory, 'passage');
  expect(selectPromise(before, memory, 'shelter')).toBe(before);
  expect(saveDeckRun(before)).toBe('saved');
  const resumed = readDeckRun('hero');
  expect(resumed.gatePromise).toEqual({ id: 'passage' });
  expect(runBattleMods(resumed, road[0])).toEqual(runBattleMods(fresh, road[0]));

  const battle = { player: { hp: 83 }, log: [], stats: { damageTaken: 17 } };
  const after = finishRunStop(resumed, 0, road, battle);
  const result = settleHearth(memory, resumed, after, road[0], battle);
  expect(result.memory).toEqual(remembered('passage'));
  expect(rewardOptions(result.run, road[0])).toEqual(rewardOptions(finishRunStop(fresh, 0, road, battle), road[0]));
  expect(saveDeckRun(result.run)).toBe('saved');
  expect(readDeckRun('hero').gatePromise).toEqual({ id: 'passage', at: 0 });
  const later = { ...result.run, pending: false, index: 1 };
  const loss = settleHearth(result.memory, later, failRun(later, 1), road[1], { log: [] });
  expect(loss.memory.kept).toEqual(['passage']);
  expect(loss.memory.last.delivered).toBe('passage');
  expect(saveDeckRun(loss.run)).toBe('saved');
  expect(readDeckRun('hero')).toBeNull();
  expect(saveHearth('hero', loss.memory)).toBe(true);
  expect(readHearth('hero')).toEqual(loss.memory);
  expect(readHearth('liv').kept).toEqual([]);
});

it('allows an explicit pass, rejects late choices and ignores duplicate result callbacks', () => {
  const memory = remembered();
  const passed = selectPromise(deck('liv'), memory, 'pass');
  expect(passed.gatePromise.id).toBe('pass');
  expect(selectPromise(passed, memory, 'passage')).toBe(passed);
  const loss = settleHearth(memory, passed, failRun(passed, 0), road[0], { stats: { parries: 4, guards: 3 } });
  expect(loss.memory.kept).toEqual([]);
  expect(loss.memory.returns).toBe(2);
  expect(settleHearth(loss.memory, loss.run, failRun(loss.run, 0), road[0], {}).memory).toBe(loss.memory);
  for (const change of [{ index: 1 }, { pending: true }, { failed: true }, { finished: true }]) {
    const blocked = { ...deck(), ...change };
    expect(selectPromise(blocked, memory, 'shelter')).toBe(blocked);
  }
});

it('distinguishes a last stand from a victory and only counts boss victories at their actual stops', () => {
  const earned = (id, index, won, stats = {}) => {
    const kept = ['shelter', 'passage'].includes(id) ? [] : ['signal', 'bolt'].includes(id) ? ['passage'] : ['passage', 'bolt'];
    const memory = remembered(...kept);
    const before = { ...selectPromise(deck(), memory, id), index };
    const after = won ? { ...before, pending: true } : failRun(before, index);
    return settleHearth(memory, before, after, road[index], { stats }).memory.kept.includes(id);
  };
  expect(earned('shelter', 0, false, { parries: 1, guards: 2 })).toBe(true);
  expect(earned('shelter', 0, false, { parries: 1, guards: 1 })).toBe(false);
  expect(earned('signal', 1, true, { parries: 2, guards: 5 })).toBe(false);
  expect(earned('signal', 1, false, { parries: 3 })).toBe(true);
  expect(earned('whole', 1, false, { damageTaken: 0 })).toBe(false);
  expect(earned('whole', 1, true, { damageTaken: 1 })).toBe(false);
  expect(earned('whole', 1, true, { damageTaken: 0 })).toBe(true);
  for (const [id, index] of [['passage', 0], ['bolt', 3], ['ember', 6]]) {
    expect(earned(id, index + 1, true)).toBe(false);
    expect(earned(id, index, false)).toBe(false);
    expect(earned(id, index, true)).toBe(true);
  }
});

it('uses the actual fatal shot from the combat log and the correct fighter voice', () => {
  const before = { ...deck('liv'), hp: 1 };
  const first = createBattle(road[0].seed, { fighter: 'liv', playerHp: 1, expeditionDeck: before.deck });
  const { state, events } = commitTurn(first, { covers: [], mods: [] });
  expect(state.phase).toBe('lost');
  const fatal = events.findLast(event => event.type === 'shot' && event.kind === 'hit');
  const { memory } = settleHearth(readHearth('liv'), before, failRun(before, 0), road[0], state);
  expect(memory.last.wound).toBe(fatal.zone);
  expect(foeName(memory.last)).toBe('관문의 사수');
  expect(welcome('liv', memory, noClears)).toContain(ZONES[fatal.zone].short);
  expect(welcome('hero', memory, noClears)).not.toBe(welcome('liv', memory, noClears));
});

it('recognizes a rematch only at that boss and preserves the stake even after victory', () => {
  const meta = { acts: 3, clears: 1 };
  for (const index of [3, 6, 9]) {
    const stop = road[index];
    const cut = stopCut(stop, ENEMIES[stop.enemy], meta, 'hero');
    const before = { ...deck(), index };
    const { memory } = settleHearth(remembered(), before, failRun(before, index), stop, {});
    const rematch = memoryCut(cut, memory, stop, index, meta, 'hero');
    expect(rematch.speech).not.toBe(cut.speech);
    expect(rematch.stake).toBe(cut.stake);
    const cleared = memoryCut(cut, remembered(), stop, index, meta, 'hero');
    expect(cleared.speech).toBe(cut.speech);
    expect(cleared.narration).not.toBe(cut.narration);
  }
});

it('a clear has no fatal wound and each completion milestone takes priority over companion chatter', () => {
  const before = { ...deck(), index: 9 };
  const { memory } = settleHearth(remembered(), before, { ...before, finished: true }, road[9],
    { stats: { parries: 3 }, log: [{ shots: ['2:hit'] }] }, true);
  expect(memory.last).toMatchObject({ won: true, wound: null, parries: 3, bond: true });
  const other = remembered('passage');
  const lines = [0, 1, 2, 3].map(clears => welcome('hero', memory, { clears }, other));
  expect(new Set(lines).size).toBe(4);
  expect(lines[0]).not.toBe(welcome('hero', memory, noClears));
  expect(lines[2]).toBe(welcome('hero', memory, { clears: 2 }));
});

it('reconciles a saved completion after a missed memory write, validates its stop and never regresses on retry', () => {
  const run = { ...deck(), index: 1, gatePromise: { id: 'passage', at: 0 } };
  saveDeckRun(run);
  expect(readHearth('hero', readDeckRun('hero')).kept).toEqual(['passage']);
  for (const id of ['ember', 'bolt', 'unknown']) {
    saveDeckRun({ ...run, gatePromise: { id, at: 0 } });
    expect(readDeckRun('hero').gatePromise?.at).toBeUndefined();
  }
  saveDeckRun({ ...run, index: 0 });
  expect(readDeckRun('hero').gatePromise.at).toBeUndefined();
  const older = remembered('passage');
  const newer = { ...remembered('passage','signal'), returns: 4 };
  saveHearth('hero', newer);
  saveHearth('hero', older);
  expect(readHearth('hero')).toEqual(newer);
});

it('retains a pending letter in the tab when the primary storage fails', () => {
  const storage = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('quota'); });
  try {
    const memory = remembered('passage');
    expect(saveHearth('hero', memory)).toBe(false);
    expect(readHearth('hero')).toEqual(memory);
    expect(saveHearth('hero', memory)).toBe(true);
    expect(sessionStorage.getItem('melee:hearth:v1:hero:pending')).toBeNull();
  } finally { storage.mockRestore(); }
});

it('keeps cut keys separate and only promises a hidden road that actually opens', () => {
  expect(new Set([cutKey(18,0,'liv',0), cutKey(18,0,'hero',0), cutKey(18,0,'hero',1)]).size).toBe(3);
  const traced = { regions: ['BELL','KILN','ASH'], route: { 4: 'KILN-N02' } };
  expect(routeWhisper('KILN-E03','hero',traced)).toContain('숨은 나루');
  expect(routeWhisper('KILN-E03','hero',{ ...traced, route: {} })).toBeNull();
  expect(routeWhisper('KILN-E03','hero',{ ...traced, regions: ['BELL','KILN','ROOT'] })).toBeNull();
});

it('isolates damaged memory from checkpoints and rejects unknown or duplicate letters', () => {
  const key = 'melee:hearth:v1:hero';
  saveDeckRun(deck());
  localStorage.setItem(key, '{');
  expect(readHearth('hero')).toEqual({ returns: 0, kept: [], last: null });
  localStorage.setItem(key, JSON.stringify({ returns: 3, kept: ['missing', 'passage', 'passage'], last: { index: 10, won: true } }));
  expect(readHearth('hero')).toEqual({ returns: 3, kept: ['passage'], last: null });
  expect(readDeckRun('hero').seed).toBe(18);
});
