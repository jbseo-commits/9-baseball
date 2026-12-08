// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Roster } from '../../src/melee/ui/Premiere.jsx';
import { fighterFor } from '../../src/melee/engine/index.js';

afterEach(cleanup);

function renderRoster(props) {
  const handlers = { onSelect: vi.fn(), onBack: vi.fn(), onMap: vi.fn(), onExpedition: vi.fn(), onPrologue: vi.fn() };
  render(<Roster fighter={fighterFor('sera')} {...handlers} {...props} />);
  return handlers;
}

it('sends a returning player into the deck expedition, not the deckless map', () => {
  const h = renderRoster({ canContinue: true });
  fireEvent.click(screen.getByRole('button', { name: /원정 출전/ }));
  expect(h.onExpedition).toHaveBeenCalledTimes(1);
  expect(h.onMap).not.toHaveBeenCalled();
  // the deckless map stays one tap away for returning players
  fireEvent.click(screen.getByRole('button', { name: '지도' }));
  expect(h.onMap).toHaveBeenCalledTimes(1);
});

it('offers to continue a saved expedition', () => {
  const h = renderRoster({ canContinue: true, savedRun: true });
  fireEvent.click(screen.getByRole('button', { name: /원정 이어하기/ }));
  expect(h.onExpedition).toHaveBeenCalledTimes(1);
});

it('starts with the prologue for a new player and keeps the map shortcut', () => {
  const h = renderRoster({ canContinue: false });
  fireEvent.click(screen.getByRole('button', { name: /프롤로그 시작/ }));
  expect(h.onPrologue).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: '지도 바로 가기' }));
  expect(h.onMap).toHaveBeenCalledTimes(1);
  expect(h.onExpedition).not.toHaveBeenCalled();
});
