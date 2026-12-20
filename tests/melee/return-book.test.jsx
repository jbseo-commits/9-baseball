// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRun, failRun, finishRunStop, readDeckRun, runBattleMods, runOpeningCards, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { readHearth, restorePromise, saveHearth, selectPromise, settleHearth } from '../../src/melee/campaign/hearth.js';
import { mergeTraces, openingChoices, traceFor } from '../../src/melee/campaign/return-traces.js';
import { returnShelf, traceChapter } from '../../src/melee/campaign/return-stories.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createBattle } from '../../src/melee/engine/battle.js';
import { Hearth } from '../../src/melee/ui/Hearth.jsx';
import { Homecoming } from '../../src/melee/ui/ReturnBook.jsx';

const road = expeditionBattles(18);
const fresh = (fighter = 'hero', doctrine = 'red-oath') => createRun(fighter, 18, null, doctrine);
const blank = { returns: 0, kept: [], last: null };
const loss = (memory = blank, run = fresh(), parries = 2) =>
  settleHearth(memory, run, failRun(run, run.index), road[run.index],
    { log: [{ shots: ['6:hit', '1:hit', '7:guard'] }], stats: { parries } }).memory;
const store = 'melee:hearth:v1:hero';
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
});

it('awards one page even with no promise, without granting progression for a retreat or a repeated result', () => {
  const run = fresh();
  const memory = loss(blank, run);
  const failed = failRun(run, 0);
  expect(memory).toMatchObject({ returns: 1, kept: [], traces: [{ enemy: null, falls: 1, at: 1, wound: 1, best: 2, answered: false }] });
  expect(settleHearth(memory, failed, failed, road[0], {}).memory).toBe(memory);
  expect(settleHearth(memory, run, run, road[0], {}).memory).toBe(memory);
  expect(returnShelf('hero', memory, blank).pages[0].title).toBe('젖은 칼집');
  const later = loss(loss(memory, { ...run, index: 2 }), run, 1);
  expect(later.traces).toHaveLength(2);
  expect(traceFor(later, null)).toMatchObject({ falls: 2, at: 3, best: 2 });
  expect(traceFor(later, road[2].enemy).falls).toBe(1);
});

it('rewrites the last scene on a win over that enemy only, and keeps it through a stale retry', () => {
  const run = fresh();
  const memory = loss(loss(), { ...run, index: 2 });
  const fight = { player: { hp: 70 }, stats: { parries: 5 }, log: [] };
  const won = settleHearth(memory, run, finishRunStop(run, 0, road, fight), road[0], fight).memory;
  expect(won.returns).toBe(2);
  expect(traceFor(won, null)).toMatchObject({ answered: true, best: 5 });
  expect(traceFor(won, road[2].enemy).answered).toBe(false);
  for (const fighter of ['hero', 'liv']) {
    expect(traceChapter(fighter, traceFor(won, null)).close).not.toBe(traceChapter(fighter, traceFor(memory, null)).close);
  }
  saveHearth('hero', won);
  sessionStorage.setItem(store + ':pending', JSON.stringify(memory));
  expect(readHearth('hero')).toEqual(won);
  expect(loss(won).traces[0]).toMatchObject({ falls: 2, best: 5, answered: false });
});

it('restores only a verifiable final defeat from an older save, without a write on read', () => {
  const { traces, ...old } = loss();
  const raw = JSON.stringify({ ...old, returns: 7 });
  localStorage.setItem(store, raw);
  expect(readHearth('hero').traces).toEqual([{ ...traces[0], at: 7 }]);
  expect(localStorage.getItem(store)).toBe(raw);
  expect(readHearth('liv')).toEqual(blank);
  localStorage.setItem(store, JSON.stringify({ ...old, last: { ...old.last, won: true } }));
  expect(readHearth('hero').traces).toBeUndefined();
  const t = traces[0];
  expect(mergeTraces([null, { ...t, enemy: '__proto__' }, { ...t, at: 0 }, { ...t, falls: -1 }])).toEqual({});
  expect(mergeTraces([{ ...t, wound: 9, best: -1 }]).traces).toEqual([{ ...t, wound: null, best: 0 }]);
});

it.each([['hero', 'red-oath'], ['hero', 'iron-point'], ['liv', 'thorn-reap'], ['liv', 'hinge-hook']])(
  'prepares one existing guard in %s / %s after reload without rerolling the enemy or increasing the hand', (fighter, doctrine) => {
    const run = fresh(fighter, doctrine);
    const memory = loss(blank, run);
    const battle = r => createBattle(18, { fighter, expeditionDeck: r.deck, run: runBattleMods(r, road[0]) });
    const baseline = battle(run);
    expect(openingChoices(run, blank)).toEqual([]);
    expect(selectPromise(run, blank, 'pass', 'wide').gatePromise).toEqual({ id: 'pass' });
    expect(openingChoices(run, memory)).toEqual(['wide', 'cut']);
    expect(battle(selectPromise(run, memory, 'pass'))).toEqual(baseline);
    for (const kind of ['wide', 'cut']) {
      const before = selectPromise(run, memory, kind === 'wide' ? 'pass' : 'passage', kind);
      expect(saveDeckRun(before)).toBe('saved');
      const saved = readDeckRun(fighter);
      const state = battle(saved);
      expect(state.hand.map(uid => state.cards[uid].kind)).toContain(kind);
      expect(state.hand).toHaveLength(baseline.hand.length);
      expect(state.cards).toEqual(baseline.cards);
      expect(state.intent).toEqual(baseline.intent);
      expect(state.rng).toEqual(baseline.rng);
      expect(runOpeningCards({ ...saved, index: 1 }, road[1])).toEqual(runOpeningCards({ ...run, index: 1 }, road[1]));
    }
    for (const opening of ['precise', 'focus', 'dash', '__proto__']) {
      expect(restorePromise({ ...run, gatePromise: { id: 'pass', opening } })).toEqual({ id: 'pass' });
    }
    expect(restorePromise({ ...run, deck: [], gatePromise: { id: 'pass', opening: 'cut' } })).toEqual({ id: 'pass' });
  });

it('does not push a drawn strike out of the opener to make space for the remembered guard', () => {
  const run = fresh();
  const memory = loss();
  const mods = runBattleMods(selectPromise(run, memory, 'pass', 'wide'), road[0]);
  let strikes = 0;
  for (let seed = 1; seed <= 64; seed++) {
    const battle = extra => createBattle(seed, { fighter: run.fighter, expeditionDeck: run.deck, run: extra });
    const before = battle(runBattleMods(run, road[0]));
    const after = battle(mods);
    const has = (state, kind) => state.hand.some(id => state.cards[id].kind === kind);
    if (has(before, 'quickCut')) {
      strikes++;
      expect(has(after, 'quickCut')).toBe(true);
    }
    expect(has(after, 'wide')).toBe(true);
    expect(after.intent).toEqual(before.intent);
    expect([...after.hand, ...after.deck].sort()).toEqual([...before.hand, ...before.deck].sort());
  }
  expect(strikes).toBeGreaterThan(0);
});

it('joins the two viewpoints at 3, 6 and 9 returns in either order and bounds the library', () => {
  const titles = new Set();
  for (const fighter of ['hero', 'liv']) {
    for (let returns = 0; returns <= 12; returns++) {
      const shelf = returnShelf(fighter, { returns }, { returns: 12 });
      expect(shelf.pages).toHaveLength(Math.min(returns, 9));
      expect(shelf.shared).toEqual(returnShelf(fighter, { returns: 12 }, { returns }).shared);
      expect(shelf.shared).toHaveLength(Math.min(3, Math.floor(returns / 3)));
      for (const page of [...shelf.pages, ...shelf.shared]) titles.add(page.title);
    }
    for (const enemy of [null, ...Object.keys(ENEMIES)]) {
      const page = traceChapter(fighter, { enemy, falls: 11, wound: 4, best: 3 });
      expect(page.question).toContain('가슴');
      expect(page.reply).toContain('3번');
      expect(page.close).toContain('11개');
      expect(page.place).toBeTruthy();
    }
  }
  expect(titles.size).toBe(21);
  expect(returnShelf('sera', { returns: 12 }, { returns: 12 }).pages).toEqual([]);
});

const tap = name => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));
it('opens a linked chapter, stops auto at the last beat, and closes without rewarding rereads', () => {
  vi.useFakeTimers();
  const memory = loss(loss(loss()));
  render(<Homecoming fighter="hero" memory={memory} companion={memory} failed muted />);
  expect(screen.getByText(/엇갈린 기억이 이어졌다/)).toBeTruthy();
  fireEvent.click(screen.getByText('기억 펼치기'));
  tap('자동 끔');
  act(() => vi.advanceTimersByTime(6500));
  act(() => vi.advanceTimersByTime(6500));
  expect(screen.getByRole('button', { name: '자동 끔' }).getAttribute('aria-pressed')).toBe('false');
  tap('다른 쪽 기억');
  expect(screen.getByText('손이 닿는 높이')).toBeTruthy();
  tap('다음'); tap('이전'); tap('목차');
  tap(/관문의 사수/);
  tap('다음'); tap('다음'); tap('돌아가기');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(readHearth('hero')).toEqual(blank);
});

it('cancels only the reader at the fire and leaves the selected guard and uncommitted promise intact', () => {
  const choose = vi.fn();
  render(<Hearth fighter="hero" run={fresh()} memory={loss()} meta={{ clears: 0 }} companion={blank} onChoose={choose} muted />);
  fireEvent.click(screen.getByText('넓은 가드'));
  fireEvent.click(screen.getByText('귀환록'));
  const book = screen.getByRole('dialog', { name: '검은 검사의 귀환록' });
  fireEvent(book, new Event('cancel', { cancelable: true }));
  expect(choose).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: '넓은 가드' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

it('still leads directly to the latest opponent scene beyond the last authored chapter', () => {
  const memory = loss({ ...blank, returns: 10 }, fresh('liv', 'thorn-reap'));
  render(<Homecoming fighter="liv" memory={memory} companion={blank} failed muted />);
  fireEvent.click(screen.getByText('매듭 이야기'));
  expect(screen.getByRole('heading', { name: '관문의 사수' })).toBeTruthy();
  tap('귀환록 닫기');
  expect(screen.queryByRole('dialog')).toBeNull();
});
