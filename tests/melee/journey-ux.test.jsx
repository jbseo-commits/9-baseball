// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Title, Roster } from '../../src/melee/ui/Premiere.jsx';
import { WorldIntro } from '../../src/melee/ui/WorldLore.jsx';
import { DeckReader } from '../../src/melee/ui/DeckReader.jsx';
import { CARD_DEFS } from '../../src/melee/engine/content.js';
import { fighterFor } from '../../src/melee/engine/fighters.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { createRun, saveDeckRun, readDeckRun } from '../../src/melee/campaign/deck-run.js';
import Expedition from '../../src/melee/ui/Expedition.jsx';

afterEach(() => { cleanup(); localStorage.clear(); });

it('shows only playable save slots and sends the chosen hero directly to resume', () => {
  const resume = vi.fn();
  const saves = { hero: { index: 0, hp: 86 }, liv: { index: 2, pending: true, hp: 41 }, sera: { index: 4, hp: 75 } };
  render(<Title saves={saves} onResume={resume} />);
  const slots = within(screen.getByRole('group', { name: '원정 이어하기' }));
  expect(slots.getAllByRole('button')).toHaveLength(2);
  const liv = slots.getByRole('button', { name: /리브 이어하기/ });
  expect(liv.textContent).toContain('3전 보상 · 체력 41');
  fireEvent.click(liv);
  expect(resume).toHaveBeenCalledWith('liv');
});

for (const fighter of ['hero', 'liv']) {
  for (const doctrine of doctrinesFor(fighter)) {
    it('names the saved doctrine and explains its own strategy · ' + doctrine.id, () => {
      const run = createRun(fighter, 53, null, doctrine.id);
      const { container } = render(<Roster fighter={fighterFor(fighter)} savedRun saves={{ [fighter]: run }} />);
      expect(container.querySelector('.premiere-deck-caption h2').textContent).toBe(doctrine.name);
      expect(container.querySelector('.premiere-deck-description').textContent).toBe(DECK_CONCEPTS[doctrine.id].direction);
    });
  }
}

it('inspects the existing deck without committing a card or losing the replacement selection', () => {
  const run = createRun('hero', 53, null, 'red-oath');
  saveDeckRun({ ...run, tree: ['left-fork'], pending: true });
  const before = readDeckRun('hero');
  const { container } = render(<Expedition fighter="hero" seed={53} />);
  const offers = within(screen.getByRole('group', { name: '보상 후보' })).getAllByRole('button');
  expect(offers.length).toBeGreaterThan(1);
  for (const offer of offers) expect(offer.textContent).toMatch(/새 카드|보유/);
  fireEvent.click(offers[0]);
  expect(container.querySelector('.deck-card-delta').textContent).toContain('덱 10 → 11장');
  fireEvent.click(screen.getByRole('button', { name: '교체하기' }));
  const swap = screen.getByRole('combobox', { name: '교체할 카드' });
  fireEvent.change(swap, { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: /내 덱 10장 보기/ }));
  const reader = screen.getByRole('dialog', { name: '덱 살펴보기' });
  expect(reader.textContent).toContain('원정 덱 · 10장');
  fireEvent.click(within(reader).getByRole('button', { name: '닫기' }));
  expect(swap.value).toBe('1');
  expect(offers[0].getAttribute('aria-pressed')).toBe('true');
  expect(readDeckRun('hero')).toEqual(before);
});

it('reveals the same list for any shuffle, without mutating the draw pile', () => {
  const deck = Object.freeze(['c3', 'c2', 'c1']);
  const cards = { c1: { kind: 'cut' }, c2: { kind: 'wide' }, c3: { kind: 'cut' } };
  const view = pile => <DeckReader label="보기" battle={{ deck: pile, hand: [], discard: [], cards }} />;
  const { rerender } = render(view(deck));
  fireEvent.click(screen.getByRole('button', { name: '보기' }));
  const list = screen.getByRole('list');
  const names = list.textContent;
  expect(names).toContain('커트 가드 ×2');
  rerender(view([...deck].sort()));
  expect(list.textContent).toBe(names);
  fireEvent.click(screen.getByRole('button', { name: /버린 카드/ }));
  expect(screen.getByText('카드가 없습니다.')).toBeTruthy();
});

it('uses the displayed hand cost for each copy, including a free play', () => {
  const cards = { a: { kind: 'cut' }, b: { kind: 'cut' } };
  const battle = { cards, deck: [], hand: ['a', 'b'], discard: [] };
  const hand = [{ source: 'a', cost: 0 }, { source: 'b', cost: 2 }];
  render(<DeckReader label="카드 보기" battle={battle} hand={hand} />);
  fireEvent.click(screen.getByRole('button', { name: '카드 보기' }));
  fireEvent.click(screen.getByRole('button', { name: '손패 2' }));
  expect(screen.getByText('기력 0')).toBeTruthy();
  expect(screen.getByText('기력 2')).toBeTruthy();
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
});

for (const fighter of ['hero', 'liv']) {
  it('keeps the selected style while inspecting the starting deck · ' + fighter, () => {
    const { container } = render(<Expedition fighter={fighter} seed={53} chooseDeck />);
    const styles = within(screen.getByRole('group', { name: '시작 덱 후보' })).getAllByRole('button');
    fireEvent.click(styles[1]);
    const toggle = screen.getByRole('button', { name: /^시작 [0-9]+장$/ });
    expect(container.querySelector('.key-deck').dataset.art).toBe(doctrinesFor(fighter)[1].id); // 고른 덱의 대표 그림
    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog');
    expect(container.querySelector('.deck-reader').open).toBe(false);
    fireEvent.click(toggle);
    const reader = screen.getByRole('dialog', { name: '덱 살펴보기' });
    const concept = DECK_CONCEPTS[doctrinesFor(fighter)[1].id];
    expect(reader.open).toBe(true);
    expect(within(reader).getByRole('list').textContent).toContain(CARD_DEFS[concept.lead].name);
    fireEvent.click(within(reader).getByRole('button', { name: '닫기' }));
    expect(reader.open).toBe(false);
    expect(styles[1].getAttribute('aria-pressed')).toBe('true');
    expect(readDeckRun(fighter)).toBeFalsy();
  });
}

it('filters copies by their role while keeping the original deck order and counts', () => {
  const run = createRun('hero', 53, null, 'red-oath');
  const before = [...run.deck];
  render(<DeckReader label="카드 묶음" deck={run.deck} fighter="hero" />);
  fireEvent.click(screen.getByRole('button', { name: '카드 묶음' }));
  const group = within(screen.getByRole('group', { name: '종류별 보기' }));
  const rows = () => screen.getAllByRole('listitem');
  const total = rows().length;
  fireEvent.click(group.getByRole('button', { name: /^방어 / }));
  expect(rows().every(row => row.dataset.type === 'cover')).toBe(true);
  expect(rows().length).toBeLessThan(total);
  fireEvent.click(group.getByRole('button', { name: '전체 10' }));
  expect(rows()).toHaveLength(total);
  expect(run.deck).toEqual(before);
});

it('steps back through the world introduction without completing it', () => {
  const onDone = vi.fn();
  const { container } = render(<WorldIntro onDone={onDone} />);
  const back = screen.getByRole('button', { name: '이전 장면' });
  expect(back.disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '다음' }));
  expect(back.disabled).toBe(false);
  fireEvent.click(back);
  expect(container.querySelector('.world-intro').dataset.slide).toBe('0');
  expect(onDone).not.toHaveBeenCalled();
});

it('opens music and sound credits without starting a run', () => {
  const onStart = vi.fn();
  render(<Title saves={{}} onStart={onStart} />);
  fireEvent.click(screen.getByRole('button', { name: '제작 출처' }));
  const dialog = screen.getByRole('dialog', { name: '제작 출처' });
  expect(within(dialog).getByRole('link', { name: '음악 출처' })).toBeTruthy();
  expect(within(dialog).getByRole('link', { name: '효과음 출처' })).toBeTruthy();
  expect(within(dialog).getByRole('link', { name: '픽셀 UI 효과' })).toBeTruthy();
  expect(within(dialog).getByRole('link', { name: '픽셀 서체(Galmuri)' })).toBeTruthy();
  expect(onStart).not.toHaveBeenCalled();
});
