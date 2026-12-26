// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DECK_LIMIT, createRun, openDeckCheckpoint, readDeckMeta, readDeckRun, readNamedRecipes, relicOptions, retryDeckMeta, routeOptions, saveDeckMeta, saveDeckRun, upgradedEntry } from '../../src/melee/campaign/deck-run.js';
import { ZONES, deckEntryDef } from '../../src/melee/engine/index.js';
// Preload the real roster before measuring the mocked stage's readiness.
import '../../src/melee/art/fighters.js';
import App from '../../src/melee/ui/App.jsx';
import TechniqueDrill from '../../src/melee/ui/TechniqueDrill.jsx';
import Campaign from '../../src/melee/ui/Campaign.jsx';
import NightTrial from '../../src/melee/ui/NightTrial.jsx';
import Expedition from '../../src/melee/ui/Expedition.jsx';
import { readHearth, saveHearth } from '../../src/melee/campaign/hearth.js';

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
    until() { return 1; }
    retarget() {}
    setMuted() {}
    destroy() {}
    play() { return new Promise((resolve) => { this.finish = resolve; }); }
    skip() { this.finish?.(); }
  },
}));

vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));

// A reward test that is not about the route map starts with the next road already picked (경로 지도 가안).
const routed = (run) => {
  const [road] = routeOptions(run);
  return road ? { ...run, route: { ...run.route, [run.index + 1]: road } } : run;
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  fixture.oneHit = false;
});

it.each(['hero', 'liv'])('only teaches available actions on the first road as %s', (fighter) => {
  const road = render(<Expedition fighter={fighter} seed={11} />);
  fireEvent.click(screen.getByRole('button', { name: /이 덱으로/ }));
  expect(document.querySelector('.deck-run-meta')?.textContent).toMatch(/돌파.*예약.*한 대도.*패링/);
  road.unmount();
  render(<Expedition fighter={fighter} seed={11} ego />);
  fireEvent.click(screen.getByRole('button', { name: /이 덱으로/ }));
  const note = document.querySelector('.deck-run-meta')?.textContent;
  expect(note).toContain(fighter === 'hero' ? '“네가 정해”' : '괜찮아, 쳐');
  expect(note).toMatch(/지시.*유지/);
  expect(note).not.toMatch(/숫자 순서/);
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
  expect(readDeckRun('sera')).toEqual(original);
  fireEvent.click(screen.getByRole('button', { name: '돌아가기' }));
  expect(readDeckRun('sera')).toEqual(original);
  fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
  fireEvent.click(screen.getByRole('button', { name: '교체하고 시작' }));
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
  expect(screen.getByRole('dialog', { name: '보상을 건너뛸까요?' })).toBeTruthy();
  const cancel = screen.getByRole('button', { name: '보상 고르기' });
  expect(document.activeElement).toBe(cancel);
  fireEvent.click(cancel);
  expect(document.activeElement).toBe(skip);
  expect(readDeckRun('sera')).toEqual(before);
  fireEvent.click(skip);
  fireEvent.click(screen.getByRole('button', { name: '보상 없이 진행' }));
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: false, deck: before.deck });
});

it('shows the single growth candidate and confirms a relic separately before offering cards', async () => {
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
  // Every relic's effect is on its own card, so the three compare without opening each one (가안 2026-12-16).
  expect(relics.getByRole('button', { name: new RegExp(first.name) }).textContent).toContain(first.text);
  expect(relics.getByRole('button', { name: new RegExp(second.name) }).textContent).toContain(second.text);
  expect(screen.getByRole('region', { name: `${second.name} 상세` }).textContent).toContain('유물 0 → 1개');
  expect(readDeckRun('sera')).toEqual(grown);
  fireEvent.click(screen.getByRole('button', { name: '유물 획득' }));
  expect(readDeckRun('sera')).toMatchObject({ index: 1, pending: true, relicPending: false, relics: [second.id] });
  // The road to the next stop comes before the reward; looking at a road saves nothing, [이 길로 간다] keeps it.
  const map = within(screen.getByRole('region', { name: '다음 길 선택' }));
  expect(screen.queryByRole('group', { name: '보상 후보' })).toBeNull();
  const roads = routeOptions(readDeckRun('sera'));
  expect(roads).toHaveLength(2);
  const open = map.getAllByRole('button', { pressed: false });
  fireEvent.click(open[0]);
  expect(readDeckRun('sera').route).toBeUndefined();
  fireEvent.click(map.getByRole('button', { name: '이 길로 간다' }));
  // The hero's token walks the road on the island map first, then the pick is kept.
  await waitFor(() => expect(readDeckRun('sera').route).toEqual({ 2: roads[1] }), { timeout: 2500 });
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
  // the fallen body wakes under the gate again: the first bell rang
  expect(screen.getByRole('region', { name: '다시, 빗소리' }).textContent).toContain('첫 종이 한 번 울렸다');
  fireEvent.click(screen.getByRole('button', { name: '다시 일어선다' }));
  expect(readDeckRun('sera')).toMatchObject({ hp: 100, index: 0 });
  expect(readDeckRun('sera').deck).toContain('wide+');
  expect(readDeckRun('sera').relics).toHaveLength(1);
});

it('shows the reply from a second tab on the next return, without requiring a reload', async () => {
  const memory = { returns: 1, kept: [], last: null };
  saveHearth('hero', memory);
  saveDeckRun({ ...createRun('hero', 18, null, 'red-oath'), hp: 1, gatePromise: { id: 'pass' } });
  render(<Expedition fighter="hero" seed={18} />);
  const fight = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  saveHearth('hero', { ...memory, talks: [{ id: 'chalk', at: 1, pick: 0 }] });
  fireEvent.click(await screen.findByRole('button', { name: '결정', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: '원정 결과 보기' }));
  fireEvent.click(screen.getByRole('button', { name:'모닥불로' }));
  expect(screen.getByText(/문설주 맨 위에 빗자루/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '연과 대화' }));
  expect(screen.getByRole('heading', { name: '빗자루 검술' })).toBeTruthy();
});

it('remembers a real defeat only once, keeps the choice through reload and does not count a retreat', async () => {
  saveDeckRun({ ...createRun('hero', 18, null, 'red-oath'), hp: 1 });
  const view = render(<Expedition fighter="hero" seed={18} />);
  fireEvent.click(screen.getByRole('button', { name: '들어간다' }));
  const fight = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  fireEvent.click(await screen.findByRole('button', { name: '결정', exact: true }));
  const first = readHearth('hero');
  expect(first).toMatchObject({ returns: 1, last: { index: 0, won: false } });
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: '원정 결과 보기' }));
  expect(readHearth('hero')).toEqual(first);
  expect(screen.queryByRole('region', { name:'이번 귀환에 남은 것' })).toBeNull();
  const toFire = () => fireEvent.click(screen.getByRole('button', { name:'모닥불로' }));
  toFire();
  expect(screen.getByRole('region', { name:'이번 귀환에 남은 것' })).toBe(document.activeElement);
  expect(screen.queryByRole('region', { name:'다시, 빗소리' })).toBeNull();
  const reset = screen.getByRole('region', { name:'다음 원정' });
  expect(reset.textContent).toContain('1막 관문부터 · 체력 100');
  expect(reset.textContent).toContain('붉은 서약 시작 덱');
  expect(reset.textContent).toContain('첫 손패에 방어 1장 지정');
  expect(reset.textContent).not.toMatch(/무작위 유물|방어 1장 단련/);
  fireEvent.click(screen.getByRole('button', { name:'귀환 장면 다시 보기' }));
  expect(screen.getByRole('region', { name:'다시, 빗소리' })).toBeTruthy();
  toFire();
  expect(readHearth('hero')).toEqual(first);
  fireEvent.click(screen.getByRole('button', { name: '다시 일어선다' }));
  const hearth = screen.getByRole('dialog', { name: '문틈의 불빛' });
  expect(hearth.textContent).toContain(ZONES[first.last.wound].short);
  fireEvent.click(within(hearth).getByRole('button', { name: /망루의 사수 격파/ }));
  expect(readDeckRun('hero').gatePromise).toEqual({ id: 'passage' });
  view.unmount();
  render(<Expedition fighter="hero" seed={18} />);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText(/연과의 약속 · 망루의 사수 격파/)).toBeTruthy();
  expect(screen.getByText(/돌파를 예약/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '원정 포기' }));
  fireEvent.click(screen.getByRole('button', { name: '포기 확인' }));
  expect(readHearth('hero')).toEqual(first);
  expect(readDeckRun('hero')).toBeNull();
});

it('rolls once after a real defeat and keeps both inherited aids when switching doctrine', async () => {
  saveDeckMeta({ fighter: 'hero', acts: 2, clears: 0 });
  saveDeckRun({ ...createRun('hero', 18, null, 'red-oath'), hp: 1, gatePromise: { id: 'pass' } });
  const { container } = render(<Expedition fighter="hero" seed={18} />);
  const fight = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  fireEvent.click(await screen.findByRole('button', { name: '결정', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: '원정 결과 보기' }));
  expect(readDeckRun('hero')).toBeNull();
  const clock = vi.spyOn(Date, 'now').mockReturnValue(999);
  const dice = vi.spyOn(Math, 'random').mockReturnValue(.5);
  try {
    fireEvent.click(screen.getByRole('button', { name: '모닥불로' }));
    expect(screen.getByRole('region', { name:'다음 원정' }).textContent).toContain('무작위 유물 1개 · 기본 방어 1장 단련');
    fireEvent.click(screen.getByRole('button', { name: '다른 덱 고르기' }));
    const expected = createRun('hero', (999 ^ 500000000) >>> 0, readDeckMeta('hero'), 'iron-point');
    expect(container.querySelector('.starter-companion')?.dataset.relic).toBe(expected.relics[0]);
    clock.mockReturnValue(1100);
    fireEvent.click(screen.getByRole('button', { name: '철야의 칼끝 선택' }));
    fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
    expect(readDeckRun('hero')).toMatchObject({ seed: expected.seed, deck: expected.deck, relics: expected.relics });
  } finally { clock.mockRestore(); dice.mockRestore(); }
});

it('lets Liv skip a companion visit and keeps her own letters separate on reload', () => {
  saveHearth('hero', { returns: 1, kept: ['passage'], last: null });
  saveDeckRun(createRun('liv', 18, null, 'thorn-reap'));
  const view = render(<Expedition fighter="liv" seed={18} />);
  expect(screen.getByRole('dialog').textContent).toContain('전 연이에요');
  fireEvent.click(screen.getByRole('button', { name: '들어간다' }));
  const hearth = screen.getByRole('dialog', { name: '빈 배 한 척' });
  expect(hearth.textContent).toContain('검은 검사');
  fireEvent.click(within(hearth).getByRole('button', { name: '그냥 들어간다' }));
  view.unmount();
  render(<Expedition fighter="liv" seed={18} />);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(readDeckRun('liv').gatePromise).toEqual({ id: 'pass' });
  expect(readHearth('liv').returns).toBe(0);
  expect(readHearth('liv').kept).toEqual([]);
});

it('does not resolve the hearth choice over another tab’s newer checkpoint', () => {
  const initial = createRun('hero', 18, null, 'red-oath');
  saveHearth('hero', { returns: 1, kept: [], last: null });
  saveDeckRun(initial);
  render(<Expedition fighter="hero" seed={18} />);
  saveDeckRun({ ...initial, index: 2 });
  fireEvent.click(screen.getByRole('button', { name: /화살이 멎으면/ }));
  expect(screen.getByRole('alert').textContent).toContain('다른 탭');
  expect(readDeckRun('hero').index).toBe(2);
  expect(readHearth('hero')).toEqual({ returns: 1, kept: [], last: null });
});

it('clears an upgraded card selected for removal when switching to the training reward', async () => {
  const run = createRun('sera', 11);
  const deck = ['wide+', ...run.deck.slice(1)];
  // 단련·덜어내기는 보스 앞 숨 고르기(seed 11: 2번째 정거장)에서만 열린다
  saveDeckRun(routed({ ...run, index: 2, pending: true, hp: 47, deck }));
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
  expect(readDeckRun('sera')).toMatchObject({ deck: expect.arrayContaining(['wide+', expect.stringMatching(/^assist\+\d$/)]), pending: false, hp: 47, index: 3 });
});

it('opens the big gate only after accepting the boss win, and replay cannot spend the reward', async () => {
  fixture.oneHit = true;
  const run = createRun('hero', 11, null, 'red-oath');
  saveDeckRun({ ...run, index: 3, tree: ['left-fork', 'left-form'], deck: run.deck.map(() => 'precise') });
  const { container } = render(<Expedition fighter="hero" seed={11} />);
  const click = async name => fireEvent.click(await screen.findByRole('button', { name }));
  const replay = '1막 다시 보기 · 문턱을 넘은 수레';
  expect(screen.queryByText(replay)).toBeNull();
  await click('맞선다');
  const enter = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(enter.disabled).toBe(false));
  fireEvent.click(enter);
  fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
  fireEvent.keyDown(window, { key: '5' });
  await click('결정');
  fireEvent(window, new Event('pagehide')); // 손으로 패링하는 턴은 판정이 끝나거나 창을 닫는 순간 결과가 남는다
  const reward = readDeckRun('hero');
  expect(reward).toMatchObject({ index: 3, pending: true, relicPending: true });
  expect(container.querySelector('.gate-passage')).toBeNull();
  await click('넘기기');
  await click('경로 계속');
  expect(container.querySelector('.gate-passage')?.dataset.shot).toBe('release');
  await click('길을 이어 간다');
  expect(container.querySelector('.gate-passage')).toBeNull();
  expect(screen.getByRole('heading', { name: '성장 선택' })).toBeTruthy();
  fireEvent.click(container.querySelector('.bell-log > summary'));
  await click(replay);
  await click('돌아간다');
  expect(readDeckRun('hero')).toEqual(reward);
});

it('restores a won fight as the pending relic reward even when the win animation never finished', async () => {
  fixture.oneHit = true;
  const run = createRun('sera', 11);
  // relics come only from elites and bosses (seed 11: index 2 is the act-1 elite)
  saveDeckRun({ ...run, index: 2, deck: run.deck.map(() => 'precise') });
  const mounted = render(<Expedition fighter="sera" seed={11} />);
  const enter = screen.getByRole('button', { name: '싸운다' });
  await waitFor(() => expect(enter.disabled).toBe(false));
  fireEvent.click(enter);
  fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
  fireEvent.keyDown(window, { key: '5' });
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  fireEvent(window, new Event('pagehide')); // 손으로 패링하는 턴은 판정이 끝나거나 창을 닫는 순간 결과가 남는다
  expect(screen.queryByRole('dialog', { name: '승리' })).toBeNull();
  expect(readDeckRun('sera')).toMatchObject({ index: 2, pending: true, relicPending: true });

  mounted.unmount();
  render(<Expedition fighter="sera" seed={11} />);
  expect(screen.getByRole('heading', { name: '고급 유물 하나를 고른다' })).toBeTruthy();
});

it('starts with a compact deck, allows inspection, and shows the full deck and path on defeat', () => {
  saveDeckRun({ ...createRun('sera', 11, null, 'ossuary-wall'), tree: ['left-fork'] });
  const leave = vi.fn();
  const { container } = render(<Expedition fighter="sera" seed={11} onMap={leave} />);
  const notes = () => [...container.querySelectorAll('.deck-run-overview > details')];
  expect(notes()[0].open).toBe(false);
  expect(notes()[0].querySelector('summary').textContent).toMatch(/덱 \d+\/\d+장/);
  expect(notes()[1].open).toBe(false);
  const summary = notes()[0].querySelector('summary');
  fireEvent.click(summary);
  expect(notes()[0].open).toBe(true);
  expect(notes()[0].querySelectorAll('li').length).toBeGreaterThan(0);
  fireEvent.click(summary);
  expect(notes()[0].open).toBe(false);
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

it.each([false, true])('opens the act without adding a second step, reduced motion %s', reduced => {
  saveDeckRun({ ...createRun('sera', 11), index: 4 });
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  try {
    render(<Expedition fighter="sera" seed={11} />);
    const next = screen.getByRole('button', { name: '들어간다' });
    const intro = next.closest('[data-kind=region]');
    expect(intro.querySelectorAll('.world-cut-frame')).toHaveLength(reduced ? 0 : 1);
    fireEvent.click(next);
    expect(screen.getByRole('button', { name: '싸운다' })).toBeTruthy();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([false, true])('introduces the boss once after its sprite is drawn, reduced motion %s', async (reduced) => {
  saveDeckRun({ ...createRun('sera', 11), index: 3 });
  const loaded = [];
  const paint = vi.fn();
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
    return new Proxy({ canvas: this, drawImage: paint }, { get: (g, key) => g[key]
      ?? (/Gradient$/.test(key) ? () => ({ addColorStop() {} }) : () => {}) });
  });
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  vi.stubGlobal('Image', class {
    set src(value) { loaded.push(() => this.onload?.()); }
  });
  try {
    const view = render(<Expedition fighter="sera" seed={11} />);
    const intro = screen.getByRole('dialog', { name: '쌍종의 관문지기' });
    expect(paint).not.toHaveBeenCalled();
    await act(async () => { loaded.forEach(draw => draw()); });
    expect(paint).toHaveBeenCalled();
    // The boss is seen before its name. Reduced motion opens on the settled scene with every word.
    expect(intro.dataset.told).toBe(String(reduced));
    fireEvent.click(within(intro).getByRole('button', { name: '맞선다' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    view.unmount();
    render(<Expedition fighter="sera" seed={11} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '싸운다' })).toBeTruthy();
  } finally {
    context.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('keeps scrollable lore open while reading and dismisses even if local storage is full', () => {
  saveDeckRun({ ...createRun('sera', 11), index: 3 });
  blockWrites('localStorage');
  try {
    render(<Expedition fighter="sera" seed={11} />);
    const intro = screen.getByRole('dialog', { name: '쌍종의 관문지기' });
    const copy = intro.querySelector('.world-cut-text');
    Object.defineProperties(copy, { scrollHeight: { value: 510 }, clientHeight: { value: 160 } });
    fireEvent.click(within(intro).getByText(/세어야 할 이름이 남았나/));
    expect(screen.getByRole('dialog')).toBe(intro);
    fireEvent.click(within(intro).getByRole('button', { name: '맞선다' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '싸운다' })).toBeTruthy();
    vi.unstubAllGlobals();
    fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
    expect(readDeckRun('sera').index).toBe(3);
  } finally {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  }
});

it('recovers 47 HP in this tab after quota failure and retries the newest reward checkpoint', async () => {
  const run = createRun('sera', 11);
  const hurt = routed({ ...run, hp: 47, pending: true });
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
  const run = routed({ ...createRun('sera', 11), index: 2, pending: true, hp: 47 });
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
    // the camp sits right before the act boss, so the boss cut takes focus next
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: '맞선다' })));
    const after = readDeckRun('sera');
    expect(after.index).toBe(3);
    expect(after.deck).toEqual(run.deck.map((entry, i) => i === at ? result : entry));
  } finally {
    vi.unstubAllGlobals();
  }
});

it('rejects stale writes from a normally saving tab, including deletion and same-index deck changes', () => {
  const initial = { ...createRun('sera', 11), index: 2 };
  saveDeckRun(initial);
  const first = openDeckCheckpoint('sera');
  const stale = openDeckCheckpoint('sera');
  const current = { ...initial, index: 4 };
  expect(saveDeckRun(current, first)).toBe('saved');
  expect(saveDeckRun({ ...initial, index: 3 }, stale)).toBe('conflict');
  expect(saveDeckRun({ ...initial, failed: true }, stale)).toBe('conflict');
  expect(readDeckRun('sera').index).toBe(4);
  const editing = openDeckCheckpoint('sera');
  expect(saveDeckRun({ ...current, deck: [...current.deck, 'assist'] }, first)).toBe('saved');
  expect(saveDeckRun(current, editing)).toBe('conflict');
  const resumed = openDeckCheckpoint('sera');
  expect(saveDeckRun({ ...current, finished: true }, first)).toBe('saved');
  expect(saveDeckRun(current, resumed)).toBe('conflict');
  expect(readDeckRun('sera')).toBeNull();
});

it('does not discard a newer run from an already open expedition', () => {
  const run = createRun('sera', 11);
  saveDeckRun(run);
  render(<Expedition fighter="sera" seed={11} />);
  fireEvent.click(screen.getByRole('button', { name: '원정 포기' }));
  saveDeckRun({ ...run, index: 4, hp: 52 });
  fireEvent.click(screen.getByRole('button', { name: '포기 확인' }));
  expect(screen.getByRole('button', { name: '최신 기록 불러오기' })).toBeTruthy();
  expect(readDeckRun('sera')).toMatchObject({ index: 4, hp: 52 });
  expect(screen.queryByRole('heading', { name: '원정 실패' })).toBeNull();
});

it('retries a partially written checkpoint after only the recipes failed', () => {
  const storage = localStorage;
  const cursor = openDeckCheckpoint('sera');
  const run = createRun('sera', 7);
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => {
      if (key.includes('deck-recipes')) throw new Error('no space');
      storage.setItem(key, value);
    },
  });
  try {
    expect(saveDeckRun(run, cursor)).toBe('temporary');
    expect(JSON.parse(storage.getItem('melee:deck-run:v1:sera')).seed).toBe(7);
  } finally { vi.unstubAllGlobals(); }
  expect(saveDeckRun({ ...run, hp: 71 }, cursor)).toBe('saved');
  expect(readDeckRun('sera').hp).toBe(71);
});

it('reports only the failed unlock, keeps the first boss checkpoint and retries the award', async () => {
  fixture.oneHit = true;
  const run = createRun('sera', 11);
  saveDeckRun({ ...run, index: 3, deck: run.deck.map(() => 'precise') });
  const storage = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.getItem(key),
    removeItem: (key) => storage.removeItem(key),
    setItem: (key, value) => {
      if (key.includes('deck-meta:')) throw new Error('no space');
      storage.setItem(key, value);
    },
  });
  try {
    render(<Expedition fighter="sera" seed={11} />);
    const enter = screen.getByRole('button', { name: '싸운다' });
    await waitFor(() => expect(enter.disabled).toBe(false));
    fireEvent.click(enter);
    fireEvent.click((await screen.findAllByRole('button', { name: /정밀 받기/ }))[0]);
    fireEvent.keyDown(window, { key: '5' });
    fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
    fireEvent(window, new Event('pagehide')); // 손으로 패링하는 턴은 판정이 끝나거나 창을 닫는 순간 결과가 남는다
    expect(readDeckRun('sera')).toMatchObject({ index: 3, pending: true });
    expect(screen.getByRole('alert').textContent).toContain('해금 기록 저장 실패');
    expect(readDeckMeta('sera').acts).toBe(0);
    expect(readDeckMeta('sera', { includePending: true }).acts).toBe(1);
    expect(sessionStorage.getItem('melee:deck-meta-recovery:v1:sera')).toBeTruthy();
  } finally { vi.unstubAllGlobals(); }
  fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
  expect(screen.queryByText(/해금 기록 저장 실패/)).toBeNull();
  expect(readDeckMeta('sera')).toMatchObject({ acts: 1, clears: 0 });
  expect(sessionStorage.getItem('melee:deck-meta-recovery:v1:sera')).toBeNull();
});

it('handles silent dropped unlock writes with session storage blocked and retries exactly once', () => {
  const fighter = 'liv';
  const stored = localStorage;
  vi.stubGlobal('localStorage', { getItem: (key) => stored.getItem(key), setItem: () => {} });
  blockWrites('sessionStorage');
  try {
    expect(saveDeckMeta({ fighter, acts: 3, clears: 1 })).toBe('memory');
    expect(readDeckMeta(fighter).clears).toBe(0);
  } finally { vi.unstubAllGlobals(); }
  expect(retryDeckMeta(fighter)).toBe('saved');
  expect(retryDeckMeta(fighter)).toBe('saved');
  expect(readDeckMeta(fighter)).toEqual({ fighter, acts: 3, clears: 1 });
});

it('recovers a queued unlock across reload without duplicating a clear or erasing newer totals', () => {
  const fighter = 'hero';
  sessionStorage.setItem('melee:deck-meta-recovery:v1:hero', JSON.stringify({ fighter, acts: 3, clears: 2 }));
  localStorage.setItem('melee:deck-meta:v1:hero', JSON.stringify({ acts: 3, clears: 3 }));
  expect(retryDeckMeta(fighter)).toBe('saved');
  expect(retryDeckMeta(fighter)).toBe('saved');
  expect(readDeckMeta(fighter)).toEqual({ fighter, acts: 3, clears: 3 });
  expect(sessionStorage.getItem('melee:deck-meta-recovery:v1:hero')).toBeNull();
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
  fireEvent.click(screen.getByRole('button', { name: '전투 메뉴' }));
  fireEvent.click(screen.getByRole('button', { name: '완성기 비교' }));
  expect(screen.getByRole('button', { name: /흰 틈의 방벽/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /철문 돌파/ }));
  fireEvent.click(screen.getByRole('button', { name: '싸운다' }));
  expect(await screen.findByRole('button', { name: /^철문 돌파 · 완성기/ })).toBeTruthy();
  expect(readDeckRun('sera')).toMatchObject({ hp: 47, seed: 11, index: 0 });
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

it('opens the attack order and current hand without letting battle shortcuts edit the plan', async () => {
  const { container } = render(<App fighter="sera" seedInput={2} expeditionDeck={['wide', 'wide', 'precise', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }} />);
  const info = () => screen.findByRole('button', { name: /전투 정보/ });
  await info();
  const card = container.querySelector('.melee-hand .k-wide');
  fireEvent.click(card);
  const before = card.getAttribute('aria-pressed');
  expect(before).toBe('true');
  // With a card in hand the shot targets and the information button are separate.
  fireEvent.click(await info());
  const dialog = screen.getByRole('dialog', { name: '전투 정보' });
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('기본 반격');
  expect(dialog.textContent).toContain('넓은 가드');
  expect(dialog.querySelectorAll('li').length).toBeGreaterThan(0);
  fireEvent.keyDown(window, { key: '5' });
  fireEvent.keyDown(window, { key: 'Enter' });
  expect(card.getAttribute('aria-pressed')).toBe(before);
  expect(container.querySelector('.melee-root').dataset.battlePhase).toBe('plan');
  fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
  expect(dialog.open).toBe(false);
  fireEvent.keyDown(window, { key: '5' });
  expect(card.getAttribute('aria-pressed')).toBe('false');
});

it('shows the camp as three compared options with a health-based advice, the boss scout, and a receipt after resting (가안)', () => {
  const run = routed({ ...createRun('sera', 11), index: 2, pending: true, hp: 47 });
  saveDeckRun(run);
  render(<Expedition fighter="sera" seed={11} />);
  const options = within(screen.getByRole('group', { name: '보상 종류' }));
  const rest = options.getByRole('button', { name: /^휴식/ });
  expect(rest.textContent).toContain('체력 47 → 77');
  expect(rest.textContent).toContain('추천');
  expect(rest.getAttribute('aria-pressed')).toBe('true');
  expect(options.getByRole('button', { name: /^덜어내기/ }).textContent).toContain(`덱 ${run.deck.length} → ${run.deck.length - 1}장`);
  expect(screen.getByText('보스 정찰')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '회복하기' }));
  expect(readDeckRun('sera')).toMatchObject({ hp: 77, pending: false, index: 3 });
  expect(screen.getByRole('status').textContent).toContain('체력 47 → 77');
});

it('folds the extra camp briefing and allows a different choice when rest is unavailable', () => {
  saveDeckRun(routed({ ...createRun('sera', 11), index: 2, pending: true, hp: 100 }));
  render(<Expedition fighter="sera" seed={11} />);
  const scout = screen.getByText('보스 정찰').closest('details');
  expect(scout.open).toBe(false);
  fireEvent.click(scout.querySelector('summary'));
  expect(scout.open).toBe(true);
  const options = within(screen.getByRole('group', { name: '보상 종류' }));
  expect(options.getByRole('button', { name: /^휴식.*체력 가득 참/ }).disabled).toBe(true);
  expect(options.getByRole('button', { name: /^단련.*추천/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(options.getByRole('button', { name: /^덜어내기/ }));
  expect(screen.getByRole('group', { name: '뺄 카드' })).toBeTruthy();
  expect(readDeckRun('sera').pending).toBe(true);
});

it('says what the next fight pays inside the progress line before fighting (가안)', () => {
  saveDeckRun({ ...createRun('sera', 11), index: 1 });
  const { container } = render(<Expedition fighter="sera" seed={11} />);
  const spoils = container.querySelector('.deck-run-progress .is-spoils').textContent;
  expect(spoils).toContain('이기면');
  expect(spoils).toContain('카드 한 장');
});

it('replays the actual exchange without spending the next plan or changing the turn', async () => {
  const { container } = render(<App fighter="sera" seedInput={2} expeditionDeck={['wide', 'wide', 'precise', 'cut', 'wide', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }} />);
  const menu = () => screen.getByRole('button', { name: '전투 메뉴' });
  await screen.findByRole('button', { name: '전투 메뉴' });
  fireEvent.click(container.querySelector('.melee-go'));
  fireEvent.click(await screen.findByRole('button', { name: '넘기기' }));
  await screen.findByText('2턴');
  fireEvent.click(container.querySelector('.melee-hand .melee-card:not(.is-basic)'));
  fireEvent.keyDown(window, { key: '5' });
  const before = () => [container.querySelector('.melee-turn').textContent,
    ...Array.from(container.querySelectorAll('.melee-hand .melee-card'), b => [b.textContent, b.classList.contains('is-used')])];
  const decision = before();
  expect(container.querySelector('.melee-card.is-used')).toBeTruthy();
  fireEvent.click(menu());
  fireEvent.click(screen.getByRole('button', { name: '직전 턴 다시 보기' }));
  await screen.findByText('1턴');
  fireEvent.click(screen.getByRole('button', { name: '넘기기' }));
  await screen.findByText('2턴');
  expect(before()).toEqual(decision);
});

it('keeps the expedition checkpoint through a daily victory, replay and reward cancellation', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-15T02:00:00Z'));
  saveDeckRun(createRun('liv', 53));
  const original = readDeckRun('liv');
  const { container } = render(<NightTrial initialFighter="liv" onBack={vi.fn()} />);
  const button = (name) => screen.findByRole('button', { name });
  const click = async (name) => fireEvent.click(await button(name));
  await click(/첫 종을 울린다/);
  await click(/연계 보기/);
  const used = () => Array.from(container.querySelectorAll('.melee-card.is-used'), c => c.dataset.source);
  const placed = used();
  expect(placed.length).toBeGreaterThan(0);
  const reserved = () => container.querySelector('.melee-mastery').getAttribute('aria-pressed');
  fireEvent.click(container.querySelector('.melee-mastery'));
  expect(reserved()).toBe('true');
  await click('되돌리기');
  expect(reserved()).toBe('false');
  expect(used()).toEqual(placed);
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
  expect(used()).toEqual([]);
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
  expect(used()).toEqual(placed);
  await click('전투 메뉴');
  await click('다시 적용');
  expect(reserved()).toBe('true');
  await click('전투 메뉴');
  await click('배치 초기화');
  expect(used()).toEqual([]);
  expect(await button(/연계 보기/)).toBeTruthy();
  await click('전투 메뉴');
  await click('되돌리기');
  expect(reserved()).toBe('true');
  expect(used()).toEqual(placed);
  fireEvent.click(container.querySelector('.melee-plan .melee-go'));
  await click('넘기기');
  const chain = () => container.querySelector('.melee-winning-strikes').textContent;
  await button('다시 보기');
  const actual = chain();
  expect(actual).toContain('가시밭 쓸기');
  await click('다시 보기');
  await click('넘기기');
  await button('시련 계속');
  expect(chain()).toBe(actual);
  await click('시련 계속');
  expect(container.querySelectorAll('.bell-route .won')).toHaveLength(1);
  expect(container.querySelector('.bell-head').textContent).toContain('1,400');
  expect((await button(/숨 고르기/)).disabled).toBe(true);
  await click(/도전 포기/);
  await click('계속하기');
  await click(/엮은 매듭/);
  await click('전투 메뉴');
  await click('시련 나가기');
  await click('돌아가기');
  expect(container.querySelector('.bell-picks')).toBeTruthy();
  expect(readDeckRun('liv')).toEqual(original);
});

it('ends early defeat on the day ledger and allows a fresh retry', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-15T02:00:00Z'));
  const { container } = render(<NightTrial initialFighter="hero" onBack={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /첫 종을 울린다/ }));
  for (let i = 0; i < 14; i++) {
    await waitFor(() => expect(container.querySelector('.melee-result, .melee-plan .melee-go')).toBeTruthy());
    if (container.querySelector('.melee-result')) break;
    fireEvent.click(container.querySelector('.melee-plan .melee-go'));
    fireEvent.click(await screen.findByRole('button', { name: '넘기기' }));
  }
  fireEvent.click(screen.getByRole('button', { name: '기록 보기' }));
  expect(container.querySelectorAll('.bell-route .lost')).toHaveLength(1);
  expect(container.querySelector('.bell-route [aria-current]')).toBeNull();
  expect(container.querySelector('.bell-score strong').textContent).toContain('0 점');
  fireEvent.click(screen.getByRole('button', { name: '같은 덱 재도전' }));
  await screen.findByText('1턴');
});

it('counts a zero-detail touch click only once and still accepts keyboard activation', async () => {
  const { container } = render(<App fighter="sera" seedInput={2} expeditionDeck={['wide', 'wide', 'precise', 'cut', 'wide', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }} />);
  await screen.findByRole('button', { name: '전투 메뉴' });
  const card = container.querySelector('.melee-hand .melee-card:not(.is-basic)');
  const touch = { pointerType: 'touch', pointerId: 1, clientX: 50, clientY: 120, bubbles: true };
  fireEvent.pointerDown(card, touch);
  fireEvent.pointerUp(card, touch);
  expect(card.classList.contains('is-used')).toBe(true);
  fireEvent(card, new PointerEvent('click', { ...touch, detail: 0 }));
  expect(card.classList.contains('is-used')).toBe(true);
  fireEvent.click(card, { detail: 0 });
  expect(card.classList.contains('is-used')).toBe(false);
});

it('does not let the defeated tab start a second fight when another tab owns a newer checkpoint',async()=>{
  const run = { ...createRun('hero',18,null,'red-oath'), hp:1 };
  saveDeckRun(run);
  render(<Expedition fighter="hero" seed={18} />);
  fireEvent.click(screen.getByRole('button',{name:'들어간다'}));
  const fight=screen.getByRole('button',{name:'싸운다'});
  await waitFor(()=>expect(fight.disabled).toBe(false));
  fireEvent.click(fight);
  const confirm=await screen.findByRole('button',{name:'결정',exact:true});
  const newer={...readDeckRun('hero'),index:2,hp:43};
  saveDeckRun(newer);
  fireEvent.click(confirm);
  fireEvent.click(await screen.findByRole('button',{name:'넘기기'}));
  fireEvent.click(await screen.findByRole('button',{name:'원정 결과 보기'}));
  const refresh=await screen.findByRole('button',{name:'최신 기록 불러오기'});
  expect(screen.queryByRole('button',{name:'싸운다'})).toBeNull();
  expect(screen.queryByRole('button',{name:'원정 포기'})).toBeNull();
  expect(document.activeElement).toBe(refresh);
  expect(readDeckRun('hero')).toMatchObject({index:2,hp:43});
  expect(readHearth('hero').returns).toBe(0);
});

it('records a turn left halfway by the odds, once, and keeps the old rule when automatic parry is on', async () => {
  const roll = vi.fn();
  const start = async () => {
    const ui = render(<App fighter="hero" seedInput={5} startDistance="close" onVictory={roll} onDefeat={roll} playerHp={100} />);
    fireEvent.click(await screen.findByRole('button', { name: /커트 가드/ }));
    fireEvent.click(await screen.findByRole('button', { name: '결정' }));
    return ui;
  };
  const first = await start();
  expect(document.querySelector('.timing-hint')).toBeTruthy(); // 처음에는 누르는 법을 알려 준다
  first.unmount();
  localStorage.setItem('melee:combat-settings:v1', JSON.stringify({ autoParry: true }));
  const second = await start();
  expect(document.querySelector('.timing-ring')).toBeNull();
  second.unmount();
});
