// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DECK_LIMIT, createRun, creditActClear, hasPendingActRecord, openDeckRunSession, readDeckMeta, retryActRecord, readDeckRun, readNamedRecipes, relicOptions, saveDeckMeta, saveDeckRun, upgradedEntry } from '../../src/melee/campaign/deck-run.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';
import { ZONES, deckEntryDef } from '../../src/melee/engine/index.js';
import App from '../../src/melee/ui/App.jsx';
import TechniqueDrill from '../../src/melee/ui/TechniqueDrill.jsx';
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

it('offers a fresh deck and a separate resume action on the practice map when a fighter has a saved expedition', () => {
  saveDeckRun(createRun('sera', 11));
  const enter = vi.fn();
  render(<Campaign fighter="sera" onExpedition={enter} />);
  fireEvent.click(screen.getByRole('button', { name: '새 원정' }));
  fireEvent.click(screen.getByRole('button', { name: '원정 이어하기' }));
  expect(enter.mock.calls).toEqual([[true], [false]]);
});

it('starts an expedition from the practice map when none is saved', () => {
  const enter = vi.fn();
  render(<Campaign fighter="sera" onExpedition={enter} />);
  expect(screen.getByText(/연습·도전/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: '원정 이어하기' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '원정 시작' }));
  expect(enter.mock.calls).toEqual([[true]]);
});

it('keeps the saved run while comparing decks and replaces it only after confirmation', () => {
  saveDeckRun({ ...createRun('sera', 11), hp: 64, index: 2 });
  const original = readDeckRun('sera');
  const mounted = render(<Expedition fighter="sera" seed={19} chooseDeck />);
  const defaultDrill = screen.getByRole('link', { name: '성벽 유지 연습 (새 탭)' });
  expect(defaultDrill.closest('details')).toBeNull();
  expect(defaultDrill.getAttribute('href')).toBe('?technique=shieldHold');
  const select = screen.getByRole('button', { name: '철문 행진 선택' });
  fireEvent.click(select);
  const drill = screen.getByRole('link', { name: '방패 돌진 연습 (새 탭)' });
  expect(drill.getAttribute('href')).toBe('?technique=shieldRush');
  expect(drill.getAttribute('target')).toBe('_blank');
  expect(drill.closest('main').dataset.doctrine).toBe('shield-march');
  expect(select.dataset.doctrine).toBe('shield-march');
  expect(screen.queryByRole('link', { name: '성벽 유지 연습 (새 탭)' })).toBeNull();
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

it('keeps the draft and its tentative replacement while comparing a one-battle loan', () => {
  const run = createRun('sera', 11, null, 'ossuary-wall');
  saveDeckRun({ ...run, pending: true, tree: ['left-fork'] });
  const before = readDeckRun('sera');
  render(<Expedition fighter="sera" seed={11} />);
  const paths = within(screen.getByRole('group', { name: '보상 종류' }));
  const card = within(screen.getByRole('group', { name: '보상 후보' })).getAllByRole('button')[1];
  fireEvent.click(card);
  fireEvent.click(screen.getByRole('button', { name: '교체하기' }));
  const select = screen.getByRole('combobox', { name: '교체할 카드' });
  fireEvent.change(select, { target: { value: '0' } });

  fireEvent.click(paths.getByRole('button', { name: '대여' }));
  expect(screen.queryByRole('group', { name: '보상 후보' })).toBeNull();
  expect(screen.getByRole('button', { name: '한 전투만 대여' })).toBeTruthy();
  fireEvent.click(paths.getByRole('button', { name: '카드' }));
  expect(card.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(card);
  expect(screen.getByRole('combobox', { name: '교체할 카드' }).value).toBe('0');
  expect(readDeckRun('sera')).toEqual(before);
});

it('preserves a pending reward when opening or cancelling skip confirmation', () => {
  const run = createRun('sera', 11, null, 'ossuary-wall');
  saveDeckRun({ ...run, pending: true, tree: ['left-fork'] });
  const before = readDeckRun('sera');
  render(<Expedition fighter="sera" seed={11} />);
  const skip = screen.getByRole('button', { name: '건너뛰기' });
  fireEvent.click(skip);
  expect(readDeckRun('sera')).toEqual(before);
  const cancel = screen.getByRole('button', { name: '보상 고르기' });
  expect(document.activeElement).toBe(cancel);
  fireEvent.click(cancel);
  expect(document.activeElement).toBe(skip);
  expect(readDeckRun('sera')).toEqual(before);
  fireEvent.click(skip);
  fireEvent.click(screen.getByRole('button', { name: '보상 없이 진행' }));
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: false, deck: before.deck });
});

it('shows the single growth candidate and confirms a relic separately before offering cards', () => {
  const run = createRun('sera', 11, null, 'ossuary-wall');
  saveDeckRun({ ...run, index: 1, pending: true, tree: ['left-fork'], relicPending: true });
  const before = readDeckRun('sera');
  render(<Expedition fighter="sera" seed={11} />);
  const candidates = within(screen.getByRole('group', { name: '성장 선택지' }));
  expect(candidates.getByRole('button', { pressed: true })).toBeTruthy();
  expect(readDeckRun('sera')).toEqual(before);
  fireEvent.click(screen.getByRole('button', { name: '성장 확정' }));

  const grown = readDeckRun('sera');
  expect(grown.tree).toHaveLength(2);
  const relics = within(screen.getByRole('group', { name: '유물 후보' }));
  const [first, second] = relicOptions(grown);
  fireEvent.click(relics.getByRole('button', { name: new RegExp(first.name) }));
  fireEvent.click(relics.getByRole('button', { name: new RegExp(second.name) }));
  expect(screen.getByRole('region', { name: `${second.name} 상세` }).textContent).toContain(second.text);
  expect(readDeckRun('sera')).toEqual(grown);
  fireEvent.click(screen.getByRole('button', { name: '유물 획득' }));
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: true, relicPending: false, relics: [second.id] });
  expect(screen.getByRole('group', { name: '보상 후보' })).toBeTruthy();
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
  const recap = within(result).getByRole('region', { name: '전투 복기' });
  expect(recap.textContent).toContain('체력 −1');
  expect(recap.textContent).toContain('방어를 놓지 않음');
  fireEvent.click(within(result).getByRole('button', { name: '원정 결과 보기' }));
  expect(screen.getByRole('heading', { name: '원정 실패' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '새 원정' }));
  expect(readDeckRun('sera')).toMatchObject({ hp: 100, index: 0 });
  expect(readDeckRun('sera').deck).toContain('wide+');
  expect(readDeckRun('sera').relics).toHaveLength(1);
});

it('clears an upgraded card selected for removal when switching to the training reward', async () => {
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
  // the slot reveal plays first; a tap stops the reel and 확인 applies the roll
  expect(readDeckRun('sera')).toMatchObject({ pending: true });
  fireEvent.pointerDown(screen.getByRole('dialog', { name: '단련' }));
  fireEvent.click(await screen.findByRole('button', { name: '확인' }));
  expect(readDeckRun('sera')).toMatchObject({ deck: expect.arrayContaining(['wide+', expect.stringMatching(/^assist\+\d$/)]), pending: false, hp: 47, index: 1 });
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

it('keeps the deck open between fights and opens the growth path after the run fails, with the exit back to the run menu', () => {
  saveDeckRun({ ...createRun('sera', 11, null, 'ossuary-wall'), tree: ['left-fork'] });
  const leave = vi.fn();
  const { container } = render(<Expedition fighter="sera" seed={11} onMap={leave} />);
  const notes = () => [...container.querySelectorAll('.deck-run-overview > details')];
  expect(notes()[0].open).toBe(true);
  expect(notes()[1].open).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: '원정 포기' }));
  fireEvent.click(screen.getByRole('button', { name: '포기 확인' }));
  expect(screen.getByRole('heading', { name: '원정 실패' })).toBeTruthy();
  expect(notes()[0].open).toBe(true);
  expect(notes()[1].open).toBe(true);
  fireEvent.click(screen.getAllByRole('button', { name: '나가기' })[0]);
  expect(leave).toHaveBeenCalledTimes(1);
});

function blockWrites(name) {
  const storage = globalThis[name];
  vi.stubGlobal(name, {
    getItem: (key) => storage.getItem(key),
    removeItem: (key) => storage.removeItem(key),
    setItem: () => { throw new DOMException('Storage full', 'QuotaExceededError'); },
  });
}

it('recovers 47 HP in this tab after quota failure and retries the newest reward checkpoint', async () => {
  const run = createRun('sera', 11);
  const hurt = { ...run, hp: 47, pending: true };
  const key = 'melee:deck-run:v1:sera';
  expect(saveDeckRun(hurt)).toBe('saved');
  expect(readDeckRun('sera').hp).toBe(47);
  saveDeckRun(run);
  blockWrites('localStorage');
  try {
    expect(saveDeckRun(hurt)).toBe('temporary');
    expect(JSON.parse(localStorage.getItem(key)).hp).toBe(100);
    expect(readDeckRun('sera').hp).toBe(47);
    vi.resetModules();
    const reloaded = await import('../../src/melee/campaign/deck-run.js');
    expect(reloaded.readDeckRun('sera')).toMatchObject({ hp: 47, pending: true });

    render(<Expedition fighter="sera" seed={11} />);
    expect(screen.getByRole('alert').textContent).toContain('임시 저장');
    fireEvent.click(screen.getByRole('button', { name: '건너뛰기' }));
    fireEvent.click(screen.getByRole('button', { name: '보상 없이 진행' }));
    expect(readDeckRun('sera')).toMatchObject({ index: 1, hp: 47 });
    vi.unstubAllGlobals();
    fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
    expect(screen.queryByText(/기기 저장 실패/)).toBeNull();
    expect(JSON.parse(localStorage.getItem(key))).toMatchObject({ index: 1, hp: 47, pending: false });
    expect(sessionStorage.getItem('melee:deck-recovery:v1:sera')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  }
});

it('warns when both stores are blocked and keeps the latest run during this visit', () => {
  const run = createRun('sera', 11);
  saveDeckRun(run);
  blockWrites('localStorage');
  blockWrites('sessionStorage');
  try {
    expect(saveDeckRun({ ...run, hp: 47 })).toBe('memory');
    const mounted = render(<Expedition fighter="sera" seed={11} />);
    mounted.unmount();
    render(<Expedition fighter="sera" seed={11} />);
    expect(screen.getByRole('alert').textContent).toContain('새로고침하거나 닫으면');
    expect(readDeckRun('sera').hp).toBe(47);
    vi.unstubAllGlobals();
    fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
    expect(JSON.parse(localStorage.getItem('melee:deck-run:v1:sera')).hp).toBe(47);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the original slot target through keyboard skip, audio failure and repeated confirmation', async () => {
  const run = { ...createRun('sera', 11), pending: true, hp: 47 };
  saveDeckRun(run);
  vi.stubGlobal('AudioContext', class { constructor() { throw new Error('audio unavailable'); } });
  try {
    render(<Expedition fighter="sera" seed={11} />);
    fireEvent.click(within(screen.getByRole('group', { name: '보상 종류' })).getByRole('button', { name: /^단련/ }));
    const cards = within(screen.getByRole('group', { name: '단련할 카드' }));
    const original = cards.getAllByRole('button', { name: /보조 받기/ })[0];
    const other = cards.getAllByRole('button', { name: /넓은 가드/ })[0];
    const at = run.deck.indexOf('assist');
    fireEvent.click(original);
    const opener = screen.getByRole('button', { name: '단련 적용' });
    opener.focus();
    fireEvent.click(opener);
    const modal = screen.getByRole('dialog', { name: '단련' });
    expect(modal.open).toBe(true);
    expect(document.activeElement).toBe(modal);
    fireEvent.keyDown(modal, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(modal);
    fireEvent.click(other); // force a synthetic background click despite the browser's inert modal background
    fireEvent.keyDown(modal, { key: 'Escape' });
    const confirm = await screen.findByRole('button', { name: '확인' });
    expect(document.activeElement).toBe(confirm);
    const result = upgradedEntry(run, at);
    const { extraZone } = deckEntryDef(result);
    expect(within(modal).getByRole('img').getAttribute('aria-label')).toBe(`추가 방어 ${ZONES[extraZone].name}`);
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector('.deck-run-heading h1')));
    const after = readDeckRun('sera');
    expect(after.index).toBe(1);
    expect(after.deck).toEqual(run.deck.map((entry, i) => i === at ? result : entry));
  } finally {
    vi.unstubAllGlobals();
  }
});

it('protects a newer checkpoint written by another tab from a stale retry', () => {
  const run = createRun('sera', 11);
  saveDeckRun(run);
  blockWrites('localStorage');
  try {
    saveDeckRun({ ...run, hp: 47 });
    const mounted = render(<Expedition fighter="sera" seed={11} />);
    vi.unstubAllGlobals();
    const newer = { ...run, hp: 26, index: 2 };
    localStorage.setItem('melee:deck-run:v1:sera', JSON.stringify(newer));
    fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
    expect(screen.getByRole('button', { name: '최신 기록 불러오기' })).toBeTruthy();
    expect(readDeckRun('sera')).toMatchObject({ hp: 26, index: 2 });
    mounted.unmount();
    render(<Expedition fighter="sera" seed={11} />);
    expect(screen.getByText('체력 26 / 100')).toBeTruthy();
    expect(sessionStorage.getItem('melee:deck-recovery:v1:sera')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  }
});

it('a temporarily saved defeat takes precedence over a checkpoint the browser refused to remove', async () => {
  const run = createRun('sera', 11);
  saveDeckRun(run);
  const storage = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.getItem(key),
    removeItem: () => { throw new DOMException('blocked', 'SecurityError'); },
  });
  try {
    expect(saveDeckRun({ ...run, failed: true })).toBe('temporary');
    expect(JSON.parse(storage.getItem('melee:deck-run:v1:sera')).hp).toBe(100);
    vi.resetModules();
    const fresh = await import('../../src/melee/campaign/deck-run.js');
    expect(fresh.readDeckRun('sera')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    saveDeckRun({ ...run, failed: true }); // flush the terminal backup while storage is available
  }
});

it('opens the requested Sera deck after the blind study and keeps the saved expedition intact', async () => {
  const saved = { ...createRun('sera', 13), hp: 47 };
  saveDeckRun(saved);
  const originalUrl = window.location.href;
  try {
    const { container } = render(<TechniqueDrill ash initialFighter="sera" initialDoctrine="shield-march" />);
    expect(screen.getByRole('button', { name: /철문 행진/ }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(await screen.findByRole('button', { name: '싸운다' }));
    expect(await screen.findByRole('button', { name: /^전용기 방패 돌진/ })).toBeTruthy();
    expect(container.querySelector('.melee-hand .k-marshalGuard.is-plus')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '두 덱 비교' }));
    fireEvent.click(screen.getByRole('button', { name: /납골의 성벽/ }));
    expect(new URL(window.location.href).searchParams.get('doctrine')).toBe('ossuary-wall');
    fireEvent.click(screen.getByRole('button', { name: '싸운다' }));
    expect(await screen.findByRole('button', { name: /^전용기 성벽 유지/ })).toBeTruthy();
    expect(container.querySelector('.melee-hand .k-ribbedWall.is-plus')).toBeTruthy();
    expect(readDeckRun('sera')).toEqual(saved);
  } finally {
    window.history.replaceState(null, '', originalUrl);
  }
});

it('lets a player compare real masteries, read the fixed ninth cell and return with their expedition intact', async () => {
  const saved = { ...createRun('sera', 11), hp: 47 };
  saveDeckRun(saved);
  const { container } = render(<TechniqueDrill ash />);
  fireEvent.click(screen.getByRole('button', { name: /흰 틈의 방벽/ }));
  fireEvent.click(await screen.findByRole('button', { name: '싸운다' }));
  const mastery = await screen.findByRole('button', { name: /^흰 틈의 방벽 · 완성기/ });
  expect(container.querySelector('.melee-root').dataset.enemy).toBe('ASH-B01');
  expect(mastery.getAttribute('aria-pressed')).toBe('false');
  const shape = screen.getByLabelText('가로 한 줄 · 고정 추가 방어 오른 다리');
  expect(shape.children[8].classList.contains('is-fixed')).toBe(true);
  fireEvent.focus(shape.closest('button'));
  expect(screen.getByLabelText('선택한 카드').textContent).toContain('오른 다리');
  fireEvent.click(screen.getByRole('button', { name: '완성기 비교' }));
  expect(screen.getByRole('button', { name: /흰 틈의 방벽/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /철문 돌파/ }));
  fireEvent.click(screen.getByRole('button', { name: '싸운다' }));
  expect(await screen.findByRole('button', { name: /^철문 돌파 · 완성기/ })).toBeTruthy();
  expect(readDeckRun('sera')).toMatchObject({ hp: 47, seed: 11, index: 0 });
});

it('lets a player change fighter and return from the learned exchange without changing expedition saves', async () => {
  render(<TechniqueDrill ash initialFighter="liv" />);
  const picker = screen.getByRole('combobox', { name: '연습 캐릭터' });
  expect(picker.value).toBe('liv');
  fireEvent.click(screen.getByRole('button', { name: /굳은 축의 매듭/ }));
  fireEvent.change(picker, { target: { value: 'ines' } });
  expect(screen.getByRole('button', { name: /찢어진 장막/ }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('link', { name: '캐릭터 선택으로' }).getAttribute('href')).toBe('?roster=1&fighter=ines');
  fireEvent.click(await screen.findByRole('button', { name: '싸운다' }));
  expect(await screen.findByRole('button', { name: /^찢어진 장막 · 완성기/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '완성기 비교' }));
  expect(screen.getByRole('combobox').value).toBe('ines');
  expect(readDeckRun('ines')).toBeNull();
});

it('refreshes the inspected card cost when removing a guard transfers the single-use discount', async () => {
  const { container } = render(<App fighter="sera" seedInput={2} expeditionDeck={['wide', 'wide', 'precise', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }}
    prepareBattle={(battle) => ({ ...battle, pilot: { ...battle.pilot, opening: 'shieldHold' } })} />);
  await screen.findAllByRole('button', { name: /넓은 가드/ });
  const [first, second] = container.querySelectorAll('.k-wide');
  fireEvent.click(first);
  fireEvent.keyDown(window, { key: '2' });
  fireEvent.click(second);
  fireEvent.keyDown(window, { key: '8' });
  fireEvent.pointerDown(first, { pointerId: 1 });
  const panel = screen.getByLabelText('선택한 카드');
  expect(panel.textContent).toContain('기력 1');
  fireEvent.pointerUp(window, { pointerId: 1 });
  expect(first.classList.contains('is-used')).toBe(false);
  expect(second.classList.contains('is-used')).toBe(true);
  expect(first.querySelector('.melee-cost').textContent).toBe('2');
  expect(second.querySelector('.melee-cost').textContent).toBe('1');
  expect(panel.textContent).toContain('기력 2');
});


it.each([
  ['hero', 'red-oath', '문 너머의 숨', '철야의 칼끝'],
  ['karna', 'ember-hew', '쇠에 남은 각인', '재받침'],
  ['sera', 'ossuary-wall', '다섯을 세고 나서', '철문 행진'],
  ['ines', 'veil-knives', '대답할 박자', '사라진 발자국'],
  ['liv', 'thorn-reap', '나룻줄의 무게', '갈고리의 축'],
])('closes the last battle for %s with its own coda, pre-heal HP and another doctrine to inspect', async (fighter, doctrine, title, next) => {
  fixture.oneHit = true;
  const run = { ...createRun(fighter, 11, null, doctrine), index: 9, hp: 43 };
  let offer;
  while ((offer = runTreeOffers(run)[0])) run.tree.push(offer.id);
  saveDeckRun({ ...run, deck: run.deck.map(() => 'precise') });
  saveDeckMeta({ ...readDeckMeta(fighter), acts: 2, clears: 2 });
  render(<Expedition fighter={fighter} seed={11} />);
  const fight = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
  fireEvent.keyDown(window, { key: '5' });
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: '넘기기' }));
  fireEvent.click(await screen.findByRole('button', { name: '경로 계속' }));
  expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
  expect(screen.getByText(/패링 1회 · 남은 체력 43/)).toBeTruthy();
  expect(screen.getByText(/누적 3회 돌파/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: next + ' 살펴보기' }));
  expect(screen.getByRole('button', { name: next + ' 선택' }).getAttribute('aria-pressed')).toBe('true');
  expect(readDeckRun(fighter)).toBeNull();
  expect(readDeckMeta(fighter).clears).toBe(3);
});

it('keeps the third clear when only the act record fails, then adds it once to a newer durable record', async () => {
  fixture.oneHit = true;
  const fighter = 'sera';
  const run = { ...createRun(fighter, 11), index: 9, hp: 43 };
  saveDeckRun({ ...run, deck: run.deck.map(() => 'precise') });
  saveDeckMeta({ fighter, acts: 2, clears: 2 });
  const storage = localStorage;
  const key = 'melee:deck-meta:v1:sera';
  vi.stubGlobal('localStorage', {
    getItem: (id) => storage.getItem(id), removeItem: (id) => storage.removeItem(id),
    setItem(id, value) {
      if (id === key) throw new DOMException('storage full', 'QuotaExceededError');
      storage.setItem(id, value);
    },
  });
  try {
    render(<Expedition fighter={fighter} seed={11} />);
    const enter = screen.getByRole('button', { name: '싸운다' });
    await waitFor(() => expect(enter.disabled).toBe(false));
    fireEvent.click(enter);
    fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
    fireEvent.keyDown(window, { key: '5' });
    fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
    fireEvent.click(await screen.findByRole('button', { name: '넘기기' }));
    fireEvent.click(await screen.findByRole('button', { name: '경로 계속' }));
    expect(await screen.findByText('세라 누적 3회 돌파')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('돌파 기록');
    expect(readDeckRun(fighter)).toBeNull();
    expect(JSON.parse(storage.getItem(key)).clears).toBe(2);
    const retry = screen.getByRole('button', { name: '돌파 기록 다시 저장' });
    fireEvent.click(retry);
    expect(readDeckMeta(fighter).clears).toBe(3);
    vi.unstubAllGlobals();
    // A different tab finishes a separate run before this tab can write.
    storage.setItem(key, JSON.stringify({ acts: 3, clears: 3 }));
    fireEvent.click(retry);
    expect(await screen.findByText('세라 누적 4회 돌파')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(hasPendingActRecord(fighter)).toBe(false);
    expect(retryActRecord(fighter)).toBe(true);
    expect(JSON.parse(storage.getItem(key)).clears).toBe(4);
  } finally {
    vi.unstubAllGlobals();
    retryActRecord(fighter);
  }
});

it('retries an earned act record from deck selection without starting an expedition', () => {
  const fighter = 'liv';
  blockWrites('localStorage');
  try {
    expect(creditActClear(fighter, 2, true).saved).toBe(false);
    render(<Expedition fighter={fighter} seed={11} chooseDeck />);
    expect(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' })).toBeTruthy();
    const retry = screen.getByRole('button', { name: '돌파 기록 다시 저장' });
    vi.unstubAllGlobals();
    fireEvent.click(retry);
    expect(readDeckMeta(fighter)).toMatchObject({ acts: 3, clears: 1 });
    expect(hasPendingActRecord(fighter)).toBe(false);
    expect(readDeckRun(fighter)).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    retryActRecord(fighter);
  }
});

it('keeps an open expedition bound to its own raw checkpoint across passive reads and a later mount', () => {
  const first = createRun('sera', 17, null, 'ossuary-wall');
  const key = 'melee:deck-run:v1:sera';
  localStorage.setItem(key, JSON.stringify(first, null, 2));
  const a = openDeckRunSession('sera');
  const b = openDeckRunSession('sera');
  expect(b.save({ ...b.run, index: 4, kilnRoad: 'ground' })).toBe('saved');
  expect(readDeckRun('sera')).toMatchObject({ index: 4, kilnRoad: 'ground' });
  expect(a.save({ ...a.run, index: 3, kilnRoad: 'volley' })).toBe('conflict');
  const reopened = openDeckRunSession('sera');
  expect(reopened.save({ ...reopened.run, hp: 54 })).toBe('saved');
  expect(a.save(a.run)).toBe('conflict');
  expect(readDeckRun('sera')).toMatchObject({ index: 4, hp: 54, kilnRoad: 'ground' });
});

it.each(['failed', 'finished'])('keeps an expedition removed on %s from being resurrected, and keeps the next run', (end) => {
  saveDeckRun(createRun('sera', 3, null, 'ossuary-wall'));
  const a = openDeckRunSession('sera');
  const b = openDeckRunSession('sera');
  expect(b.save({ ...b.run, [end]: true })).toBe('saved');
  expect(a.save(a.run)).toBe('conflict');
  expect(readDeckRun('sera')).toBeNull();
  const fresh = openDeckRunSession('sera');
  expect(fresh.save(createRun('sera', 43, null, 'shield-march'))).toBe('saved');
  expect(a.save({ ...a.run, failed: true })).toBe('conflict');
  expect(readDeckRun('sera')).toMatchObject({ seed: 43 });
});

it('does not credit a stale boss victory over a different expedition', async () => {
  fixture.oneHit = true;
  const run = { ...createRun('sera', 11), index: 9 };
  saveDeckRun({ ...run, deck: run.deck.map(() => 'precise') });
  const { container } = render(<Expedition fighter="sera" seed={11} />);
  const fight = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
  fireEvent.keyDown(window, { key: '5' });
  const replacement = createRun('sera', 71, null, 'shield-march');
  saveDeckRun(replacement);
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  expect(await screen.findByRole('button', { name: '최신 기록 불러오기' })).toBeTruthy();
  expect(container.querySelector('.melee-root')).toBeNull();
  expect(readDeckRun('sera')).toMatchObject({ seed: 71, index: 0 });
  expect(readDeckMeta('sera').clears).toBe(0);
});

it('retains both retry actions when the expedition and act records cannot be written', () => {
  const run = createRun('liv', 11, null, 'thorn-reap');
  saveDeckRun(run);
  blockWrites('localStorage');
  try {
    expect(creditActClear('liv', 0, false).saved).toBe(false);
    const { container } = render(<Expedition fighter="liv" seed={11} />);
    const notices = container.querySelector('.deck-save-notices');
    const resume = within(notices).getByRole('button', { name: '다시 저장', exact: true });
    const record = within(notices).getByRole('button', { name: '돌파 기록 다시 저장' });
    vi.unstubAllGlobals();
    fireEvent.click(resume);
    expect(screen.queryByRole('button', { name: '다시 저장', exact: true })).toBeNull();
    fireEvent.click(record);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(readDeckMeta('liv').acts).toBe(1);
    expect(readDeckRun('liv').seed).toBe(11);
  } finally {
    vi.unstubAllGlobals();
    retryActRecord('liv');
    saveDeckRun({ ...run, failed: true });
  }
});
