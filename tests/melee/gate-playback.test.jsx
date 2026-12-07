// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../src/melee/ui/App.jsx';

vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: class {
  async init() {} showState() {} setPlan() {} setMarksHidden() {} setSpeed() {} setMuted() {} destroy() {}
  play() { return new Promise((resolve) => { this.finish = resolve; }); }
  skip() { this.finish?.(); }
} }));
vi.mock('../../src/melee/audio.js', () => ({ createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }) }));
afterEach(cleanup);

it('advances the story only after a successful exchange finishes playing, with no success dialog', async () => {
  const onAdvance = vi.fn();
  render(<App fighter="hero" practice={{ index: 0, checkpoint: null, onAdvance }} />);
  const card = await screen.findByRole('button', { name: /넓은 가드/ });
  await waitFor(() => expect(screen.queryByText('관문으로 가는 중…')).toBeNull());
  fireEvent.click(card);
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  expect(onAdvance).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));
  await waitFor(() => expect(onAdvance).toHaveBeenCalledTimes(1));
  expect(onAdvance.mock.calls[0][0].player.hp).toBe(100);
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('keeps a failed exchange on a retry screen and does not progress the story', async () => {
  const onAdvance = vi.fn();
  render(<App fighter="hero" practice={{ index: 0, checkpoint: null, onAdvance }} />);
  await waitFor(() => expect(screen.queryByText('관문으로 가는 중…')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: '넘기기', exact: true }));
  expect(await screen.findByRole('dialog', { name: '아직, 닿지 못했다' })).toBeTruthy();
  expect(onAdvance).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '이 장면 다시', exact: true }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(await screen.findByRole('button', { name: /넓은 가드/ })).toBeTruthy();
});
