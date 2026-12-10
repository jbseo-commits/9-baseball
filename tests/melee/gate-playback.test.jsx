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
  expect(stage.setGateResolution).toHaveBeenCalledWith({ index: 0, passed: true });
  view.unmount();
  expect(stage.destroy).not.toHaveBeenCalled(); expect(sound.close).not.toHaveBeenCalled();
  expect(stage.onCue).toBe(originalCue); expect(stage.setMarksHidden).toHaveBeenLastCalledWith(true);
});

it('compares a guard and an immediate modifier by touch without placing, spending or committing', async () => {
  render(<App fighter="hero" seedInput={3} />);
  const compare = await screen.findByRole('button', { name: '손패 비교' });
  const assist = screen.getByRole('button', { name: /보조 받기/ });
  const stance = screen.getByRole('button', { name: /자세 잡기/ });
  const confirm = screen.getByRole('button', { name: '결정' });
  const clear = screen.getByRole('button', { name: '되돌리기' });
  function tap(button) {
    fireEvent.pointerDown(button, { pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerUp(button, { pointerId: 1, pointerType: 'touch' });
    fireEvent.click(button, { detail: 1 });
  }

  tap(compare);
  expect(compare.getAttribute('aria-pressed')).toBe('true');
  for (const [card, name] of [[assist, '보조 받기'], [stance, '자세 잡기']]) {
    tap(card);
    expect(screen.getByLabelText('선택한 카드').textContent).toContain(name);
    expect(card.classList.contains('is-used')).toBe(false);
  }
  expect(screen.getByLabelText('기력 3 남음')).toBeTruthy();
  expect(confirm.disabled).toBe(true);
  expect(clear.disabled).toBe(true);

  tap(compare);
  expect(compare.getAttribute('aria-pressed')).toBe('false');
  expect(confirm.disabled).toBe(false);
  tap(assist);
  expect(assist.classList.contains('is-used')).toBe(true);
  expect(screen.getByLabelText('기력 2 남음')).toBeTruthy();
  tap(stance);
  expect(stance.classList.contains('is-used')).toBe(true);
  expect(screen.getByLabelText('기력 2 남음')).toBeTruthy();
});

it('preserves an existing guard and its cost when inspecting it and another card, then leaving comparison', async () => {
  render(<App fighter="hero" seedInput={3} />);
  const compare = await screen.findByRole('button', { name: '손패 비교' });
  const assist = screen.getByRole('button', { name: /보조 받기/ });
  const precise = screen.getByRole('button', { name: /정밀 받기/ });
  fireEvent.click(assist); // detail 0 exercises the keyboard activation path.
  expect(screen.getByLabelText('기력 2 남음')).toBeTruthy();
  fireEvent.click(compare);
  fireEvent.click(assist); // the already placed card is only inspected
  fireEvent.click(precise);
  expect(screen.getByLabelText('선택한 카드').textContent).toContain('정밀 받기');
  fireEvent.keyDown(window, { key: '8' });
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(compare.getAttribute('aria-pressed')).toBe('false');
  expect(assist.classList.contains('is-used')).toBe(true);
  expect(precise.classList.contains('is-used')).toBe(false);
  expect(screen.getByLabelText('기력 2 남음')).toBeTruthy();
  fireEvent.click(assist); // normal activation removes the original placement
  expect(assist.classList.contains('is-used')).toBe(false);
  expect(screen.getByLabelText('기력 3 남음')).toBeTruthy();
});
