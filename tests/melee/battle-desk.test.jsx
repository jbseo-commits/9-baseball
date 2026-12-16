// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '../../src/melee/art/fighters.js';
import App from '../../src/melee/ui/App.jsx';

vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    async init() {}
    showState() {}
    setPlan() {}
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    play() { return Promise.resolve(); }
    skip() {}
    destroy() {}
  },
}));
vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));

afterEach(cleanup);

it('previews the same loss on HP, the attack menu and the decision, then restores it after undo', async () => {
  const { container } = render(<App fighter="hero" seedInput={53} expeditionDeck={['wide', 'wide', 'precise', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }} />);
  const go = await screen.findByRole('button', { name: '결정' });
  const loss = () => container.querySelector('.melee-pending-loss');
  const meter = container.querySelector('.s-hero .melee-hp-bar span');
  const original = meter.textContent;
  const amount = Number(go.querySelector('.volley-total i').dataset.new);
  expect(amount).toBeGreaterThan(0);
  expect(parseFloat(loss().style.width)).toBeCloseTo(amount / parseInt(original.split('/')[1]) * 100);
  fireEvent.click(container.querySelector('.melee-menu'));
  const dialog = screen.getByRole('dialog', { name: '전투 정보' });
  expect(within(dialog).getByText('공격 순서', { exact: false })).toBeTruthy();
  expect(dialog.querySelector('.tactic-order p').textContent).toContain('−' + amount);
  expect(dialog.querySelector('details').open).toBe(false);
  fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
  fireEvent.click(container.querySelector('.melee-hand .k-wide'));
  expect(go.dataset.risk).toBe('clear');
  expect(loss()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
  expect(go.dataset.risk).toBe('hit');
  expect(loss()).toBeTruthy();
  expect(meter.textContent).toBe(original);
});

it('keeps the exit from a practice fight on its result screen', async () => {
  const leave = vi.fn();
  render(<App fighter="hero" playerHp={1} seedInput={53} onExit={leave} exitLabel="훈련 설명" />);
  fireEvent.click(await screen.findByRole('button', { name: '결정' }));
  const dialog = await screen.findByRole('dialog', { name: '패배' });
  const actions = within(dialog);
  expect(actions.getByRole('button', { name: '다시' })).toBe(document.activeElement);
  fireEvent.click(actions.getByRole('button', { name: '훈련 설명' }));
  expect(leave).toHaveBeenCalledTimes(1);
});

it.each([['far', '원거리', 3], ['mid', '중거리', 8], ['close', '밀착', 12]])(
  'keeps the %s strike on the hand in sync with the plan', async (startDistance, label, amount) => {
    const { container } = render(<App fighter="hero" startDistance={startDistance} seedInput={53}
      expeditionDeck={['quickCut', 'wide', 'precise', 'cut']} runMods={{ openingCards: ['quickCut', 'wide', 'precise'] }} />);
    await screen.findByRole('button', { name: '결정' });
    expect(container.querySelector('.battle-range [aria-current="step"]').textContent.trim()).toBe(label);
    const card = container.querySelector('.melee-hand .k-quickCut');
    expect(card.querySelector('.melee-card-role').textContent).toBe('베기 ' + amount);
    // The fixed strike shares the 베기 mark of every other role tag (game-icons, not a line icon).
    expect(card.querySelector('.melee-card-role .ui-glyph')).toBeTruthy();
    expect(card.querySelector('.melee-card-role .battle-icon')).toBeNull();
    fireEvent.click(card);
    expect(container.querySelector('.melee-followup-state').textContent).toContain('베기 ' + amount);
    fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(card.classList.contains('is-used')).toBe(false);
  });

it('keeps costs visible and opens the full effect list from a busy plan', async () => {
  const { container } = render(<App fighter="hero" seedInput={53}
    expeditionDeck={['tideTurn', 'quickCut', 'wide', 'precise', 'cut']} runMods={{ openingCards: ['tideTurn', 'quickCut', 'wide'] }} />);
  await screen.findByRole('button', { name: '결정' });
  fireEvent.click(container.querySelector('.melee-hand .k-tideTurn'));
  const state = container.querySelector('.melee-followup-state');
  expect(state.querySelectorAll('span')).toHaveLength(2);
  expect(state.textContent).toContain('체력 −6');
  expect(state.textContent).toContain('소모 1장');
  fireEvent.click(screen.getByRole('button', { name: '이번 턴 효과 모두 보기' }));
  const dialog = screen.getByRole('dialog', { name: '전투 정보' });
  const list = dialog.querySelector('.battle-effects');
  expect(list.textContent).toContain('다음 턴 손패 +2 · 기력 +3');
  expect(list.textContent).toContain('이번 전투에서 사라짐');
});
