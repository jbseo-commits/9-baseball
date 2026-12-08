// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DECK_LIMIT, createRun, readDeckRun, readNamedRecipes, saveDeckMeta, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import Campaign from '../../src/melee/ui/Campaign.jsx';
import Expedition from '../../src/melee/ui/Expedition.jsx';

const fixture = vi.hoisted(() => ({ oneHit: false }));

vi.mock('../../src/melee/art/encounter-assets.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    async loadEncounter(...args) {
      const assets = await actual.loadEncounter(...args);
      if (!fixture.oneHit) return assets;
      return { ...assets, encounter: { ...assets.encounter, hp: 1,
        moves: [{ name: '정면 사격', beats: [{ kind: 'straight', zones: [4] }] }] } };
    },
  };
});

vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    async init() {}
    showState() {}
    setPlan() {}
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    destroy() {}
    play() { return new Promise((resolve) => { this.finish = resolve; }); }
    skip() { this.finish?.(); }
  },
}));

vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  fixture.oneHit = false;
});

it('offers a fresh deck and a separate resume action on the map when a fighter has a saved expedition', () => {
  saveDeckRun(createRun('sera', 11));
  const enter = vi.fn();
  render(<Campaign fighter="sera" onExpedition={enter} />);
  fireEvent.click(screen.getByRole('button', { name: '3막 원정 · 새 덱' }));
  fireEvent.click(screen.getByRole('button', { name: '3막 원정 이어하기' }));
  expect(enter.mock.calls).toEqual([[true], [false]]);
});

it('keeps the saved run while comparing decks and replaces it only after confirmation', () => {
  saveDeckRun({ ...createRun('sera', 11), hp: 64, index: 2 });
  const original = readDeckRun('sera');
  const mounted = render(<Expedition fighter="sera" seed={19} chooseDeck />);
  const select = screen.getByRole('button', { name: '철문 행진 선택' });
  fireEvent.click(select);
  expect(readDeckRun('sera')).toEqual(original);
  // the first deck is shown from the start; looking at decks never replaces the saved run
  expect(screen.getByRole('button', { name: /새 원정 시작$/ })).toBeTruthy();
  expect(readDeckRun('sera')).toEqual(original);
  fireEvent.click(screen.getByRole('button', { name: '저장된 원정 이어하기' }));
  expect(screen.getByText('체력 64 / 100')).toBeTruthy();
  expect(readDeckRun('sera')).toEqual(original);

  mounted.unmount();
  render(<Expedition fighter="sera" seed={19} chooseDeck />);
  fireEvent.click(screen.getByRole('button', { name: '철문 행진 선택' }));
  fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
  expect(readDeckRun('sera')).toMatchObject({ seed: 19, hp: 100, index: 0, doctrine: 'shield-march' });
});

it('previews a growth branch and a draft card without saving either until confirmed', () => {
  saveDeckRun({ ...createRun('hero', 11, null, 'red-oath'), pending: true });
  render(<Expedition fighter="hero" seed={11} />);
  const growth = within(screen.getByRole('group', { name: '성장 선택지' }));
  fireEvent.click(growth.getByRole('button', { name: /따라붙는 칼/ }));
  expect(readDeckRun('hero').tree).toEqual([]);
  fireEvent.click(growth.getByRole('button', { name: /박자를 훔친다/ }));
  fireEvent.click(screen.getByRole('button', { name: '성장 확정' }));
  const before = readDeckRun('hero');
  expect(before.tree).toEqual(['right-fork']);

  const cards = within(screen.getByRole('group', { name: '보상 후보' }));
  fireEvent.click(cards.getAllByRole('button')[1]);
  expect(readDeckRun('hero')).toEqual(before);
  fireEvent.click(screen.getByRole('button', { name: '덱에 추가' }));
  expect(readDeckRun('hero')).toMatchObject({ pending: false, index: 1 });
  expect(readDeckRun('hero').deck).toHaveLength(before.deck.length + 1);
});

it('shows one card detail at a time and requires a fresh replacement at the deck limit', () => {
  const run = createRun('sera', 11, null, 'ossuary-wall');
  const deck = [...run.deck, ...Array(DECK_LIMIT - run.deck.length).fill('assist')];
  saveDeckRun({ ...run, deck, pending: true, tree: ['left-fork'] });
  const before = readDeckRun('sera');
  const { container } = render(<Expedition fighter="sera" seed={11} />);
  const offers = within(screen.getByRole('group', { name: '보상 후보' }));
  expect(container.querySelector('.deck-card-inspect')).toBeNull();
  expect([...container.querySelectorAll('.deck-note, .deck-route-note')].every((details) => !details.open)).toBe(true);
  fireEvent.click(offers.getAllByRole('button')[1]);
  const select = screen.getByRole('combobox', { name: '교체할 카드' });
  const confirm = screen.getByRole('button', { name: '교체 확정' });
  expect(confirm.disabled).toBe(true);
  fireEvent.change(select, { target: { value: '0' } });
  expect(confirm.disabled).toBe(false);
  fireEvent.click(offers.getAllByRole('button')[0]);
  expect(select.value).toBe('');
  expect(confirm.disabled).toBe(true);
  expect(readDeckRun('sera')).toEqual(before);
  fireEvent.change(select, { target: { value: '0' } });
  fireEvent.click(confirm);
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: false, deck: ['shieldHold', ...deck.slice(1)] });
});

it('keeps swapping an optional action when there is room, with focus on the opened selector', () => {
  const run = createRun('sera', 11, null, 'ossuary-wall');
  saveDeckRun({ ...run, pending: true, tree: ['left-fork'] });
  const before = readDeckRun('sera');
  render(<Expedition fighter="sera" seed={11} />);
  fireEvent.click(within(screen.getByRole('group', { name: '보상 후보' })).getAllByRole('button')[1]);
  expect(screen.getByRole('button', { name: '덱에 추가' })).toBeTruthy();
  expect(screen.queryByRole('combobox', { name: '교체할 카드' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '교체하기' }));
  expect(document.activeElement).toBe(screen.getByRole('combobox', { name: '교체할 카드' }));
  fireEvent.click(screen.getByRole('button', { name: '교체 취소' }));
  expect(screen.queryByRole('combobox', { name: '교체할 카드' })).toBeNull();
  expect(readDeckRun('sera')).toEqual(before);
});

it('clears a defeated expedition as soon as the turn commits, with the result screen still available', async () => {
  const recipe = { id: 'shieldRush/wide@4', action: 'shieldRush', covers: ['wide@4'], mods: [], name: '두 번째 벽' };
  saveDeckRun({ ...createRun('sera', 11), hp: 1, recipes: [recipe] });
  saveDeckMeta({ fighter: 'sera', acts: 2, clears: 0 });
  render(<Expedition fighter="sera" seed={11} />);
  const enter = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(enter.disabled).toBe(false));
  fireEvent.click(enter);

  fireEvent.click(await screen.findByRole('button', { name: '결정', exact: true }));
  // The mock stage is still playing. Closing the tab now must not restore the previous 1 HP checkpoint.
  expect(screen.queryByRole('dialog', { name: '패배' })).toBeNull();
  expect(readDeckRun('sera')).toBeNull();
  expect(readNamedRecipes('sera')).toEqual([recipe]);
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));

  const result = await screen.findByRole('dialog', { name: '패배' });
  fireEvent.click(within(result).getByRole('button', { name: '원정 결과 보기' }));
  expect(screen.getByRole('heading', { name: '원정 실패' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '새 원정' }));
  expect(readDeckRun('sera')).toMatchObject({ hp: 100, index: 0 });
  expect(readDeckRun('sera').deck).toContain('wide+');
  expect(readDeckRun('sera').relics).toHaveLength(1);
});

it('clears an upgraded card selected for removal when switching to the training reward', () => {
  const run = createRun('sera', 11);
  const deck = ['wide+', ...run.deck.slice(1)];
  saveDeckRun({ ...run, pending: true, hp: 47, deck });
  const { container } = render(<Expedition fighter="sera" seed={11} />);
  const paths = within(screen.getByRole('group', { name: '보상 종류' }));
  fireEvent.click(paths.getByRole('button', { name: /^덜어내기/ }));
  const removal = within(screen.getByRole('group', { name: '뺄 카드' }));
  fireEvent.click(removal.getByRole('button', { name: /넓은 가드\+/ }));
  expect(container.querySelector('.deck-pick-preview').textContent).toContain('넓은 가드+');

  fireEvent.click(paths.getByRole('button', { name: /^단련/ }));
  const training = within(screen.getByRole('group', { name: '단련할 카드' }));
  expect(training.getByRole('button', { name: /넓은 가드\+/ }).disabled).toBe(true);
  expect(container.querySelector('.deck-pick-preview')).toBeNull();
  fireEvent.click(training.getAllByRole('button', { name: /보조 받기/ })[0]);
  expect(container.querySelector('.deck-pick-preview').textContent).toContain('보조 받기+');
  fireEvent.click(screen.getByRole('button', { name: '단련 적용', exact: true }));
  expect(readDeckRun('sera')).toMatchObject({ deck: expect.arrayContaining(['wide+', 'assist+']), pending: false, hp: 47, index: 1 });
});

it('restores a won fight as the pending relic reward even when the win animation never finished', async () => {
  fixture.oneHit = true;
  const run = createRun('sera', 11);
  saveDeckRun({ ...run, index: 1, deck: run.deck.map(() => 'precise') });
  const mounted = render(<Expedition fighter="sera" seed={11} />);
  const enter = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(enter.disabled).toBe(false));
  fireEvent.click(enter);
  fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
  fireEvent.keyDown(window, { key: '5' });
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  expect(screen.queryByRole('dialog', { name: '승리' })).toBeNull();
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: true, relicPending: true });

  mounted.unmount();
  render(<Expedition fighter="sera" seed={11} />);
  expect(screen.getByRole('heading', { name: '일반 유물 하나를 고른다' })).toBeTruthy();
});
