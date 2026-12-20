// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Roster } from '../../src/melee/ui/Premiere.jsx';
import { fighterFor } from '../../src/melee/engine/index.js';

afterEach(cleanup);

function renderRoster(props) {
  const handlers = { onSelect: vi.fn(), onBack: vi.fn(), onMap: vi.fn(), onExpedition: vi.fn(), onPrologue: vi.fn() };
  render(<Roster fighter={fighterFor('hero')} {...handlers} {...props} />);
  return handlers;
}

it('sends a returning player into the deck expedition, not the practice map', () => {
  const h = renderRoster({ canContinue: true });
  fireEvent.click(screen.getByRole('button', { name: /원정 출전/ }));
  expect(h.onExpedition).toHaveBeenCalledTimes(1);
  expect(h.onMap).not.toHaveBeenCalled();
  // the practice map stays one tap away for returning players
  fireEvent.click(screen.getByRole('button', { name: '연습·도전' }));
  expect(h.onMap).toHaveBeenCalledTimes(1);
});

it('offers to continue a saved expedition', () => {
  const h = renderRoster({ canContinue: true, savedRun: true });
  fireEvent.click(screen.getByRole('button', { name: /원정 이어하기/ }));
  expect(h.onExpedition).toHaveBeenCalledTimes(1);
});

it('keeps the starting cards available behind a disclosure and resets it for another fighter', () => {
  const { container, rerender } = render(<Roster fighter={fighterFor('hero')} />);
  const deck = container.querySelector('.premiere-deck');
  expect(deck.open).toBe(false);
  expect(deck.querySelector('summary').textContent).toContain('시작 덱');
  fireEvent.click(deck.querySelector('summary'));
  expect(deck.open).toBe(true);
  expect(deck.querySelectorAll('li')).toHaveLength(new Set(fighterFor('hero').startDeck).size);
  rerender(<Roster fighter={fighterFor('liv')} />);
  expect(container.querySelector('.premiere-deck').open).toBe(false);
});

it('starts with the prologue for a new player and lets them skip straight into the expedition', () => {
  const h = renderRoster({ canContinue: false });
  fireEvent.click(screen.getByRole('button', { name: /프롤로그 시작/ }));
  expect(h.onPrologue).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: '바로 원정' }));
  expect(h.onExpedition).toHaveBeenCalledTimes(1);
  expect(h.onMap).not.toHaveBeenCalled();
});

it('identifies saves per fighter and previews actual upgraded expedition cards', () => {
  const saves = { hero: { index: 2, hp: 61, deck: ['precise+1', 'cut', 'cut'], pending: true },
    liv: { index: 0, hp: 100, deck: ['wide'] }, sera: { index: 2, hp: 39, deck: ['cut'] } };
  renderRoster({ canContinue: true, savedRun: true, saves });
  expect(screen.getByText('3전 보상 · 체력 61 · 덱 3장')).toBeTruthy();
  expect(document.querySelectorAll('[data-save=yes]')).toHaveLength(2);
  expect(document.querySelector('[data-fighter="sera"][data-save]')).toBeNull();
  const deck = document.querySelector('.premiere-deck');
  expect(deck.querySelector('summary').textContent).toContain('원정 덱');
  fireEvent.click(deck.querySelector('summary'));
  expect(deck.querySelectorAll('li')).toHaveLength(2);
  expect(deck.querySelector('[aria-label*="고정 추가 방어 머리"]')).toBeTruthy();
});

it.each([false, true])('offers the Ego lesson before and after a save (saved=%s)', saved => {
  const h = renderRoster({ ego: true, canContinue: saved, mapAvailable: true, savedRun: saved });
  fireEvent.click(screen.getByRole('button', { name: '연습·도전' }));
  expect(h.onMap).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: /에고 지시 연습/ }));
  expect(h.onPrologue).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: saved ? /원정 이어하기/ : /바로 원정/ }));
  expect(h.onExpedition).toHaveBeenCalledOnce();
});
