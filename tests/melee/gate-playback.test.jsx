// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../src/melee/ui/App.jsx';

vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: class {
  async init() {} showState() {} setPlan() {} setMarksHidden() {} setSpeed() {} setMuted() {} destroy() {}
  play() { return new Promise((resolve) => { this.finish = resolve; }); }
  skip() { this.finish?.(); }
} }));
vi.mock('../../src/melee/audio.js', () => ({ createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }) }));
// Production enters the exercises with the story stage (and its art) already
// loaded. Resolve the real atlas imports before measuring the mocked controls.
beforeAll(async () => { await import('../../src/melee/art/fighters.js'); });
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
  const reply = await screen.findByRole('dialog', { name: /위쪽을 넓게/ });
  expect(reply.textContent).toContain('빛나는 카드를 차례로 모두 누르고');
  expect(reply.textContent).toContain('피해 6');
  expect(reply.open).toBe(true);
  expect(document.activeElement.textContent).toBe('이 장면 다시');
  expect(onAdvance).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '이 장면 다시', exact: true }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(await screen.findByRole('button', { name: /넓은 가드/ })).toBeTruthy();
});

it('borrows the narrative stage and audio without destroying them on exchange cleanup', async () => {
  const stage = { showState: vi.fn(), setPlan: vi.fn(), setMarksHidden: vi.fn(), setSpeed: vi.fn(), destroy: vi.fn(), onCue: vi.fn(),
    setGateResolution: vi.fn(), play: vi.fn(() => Promise.resolve()) };
  const originalCue = stage.onCue;
  const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), close: vi.fn() };
  const onAdvance = vi.fn();
  const view = render(<App fighter="hero" practice={{ index: 0, stage, sound, onAdvance }} />);
  await waitFor(() => expect(screen.queryByText('관문으로 가는 중…')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: /넓은 가드/ }));
  fireEvent.click(screen.getByRole('button', { name: '결정', exact: true }));
  await waitFor(() => expect(onAdvance).toHaveBeenCalledTimes(1));
  expect(stage.setGateResolution).toHaveBeenCalledWith({ last: false, passed: true });
  view.unmount();
  expect(stage.destroy).not.toHaveBeenCalled(); expect(sound.close).not.toHaveBeenCalled();
  expect(stage.onCue).toBe(originalCue); expect(stage.setMarksHidden).toHaveBeenLastCalledWith(true);
});
