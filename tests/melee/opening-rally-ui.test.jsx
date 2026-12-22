// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/melee/ui/App.jsx';

vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    async init() {}
    showState() {}
    setPlan() {}
    zonePoint(z) { return { x: z * 10 + 200, y: 180 }; }
    toClient(p) { return p; }
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    play() { return Promise.resolve(); }
    skip() {}
    destroy() {}
  },
}));

afterEach(cleanup);
const range = (root) => root.querySelector('.battle-range [aria-current="step"]').textContent.trim();

it('opens the first duel face to face with 일섬 shown but locked for one turn', async () => {
  const { container } = render(<App fighter="hero" seedInput={7} />);
  const go = await screen.findByRole('button', { name: '결정' });
  expect(range(container)).toBe('밀착');
  const locked = container.querySelector('.melee-hand .k-finisher');
  expect(locked.disabled).toBe(true);
  expect(locked.textContent).toContain('다음 턴');
  fireEvent.click(go);
  await vi.waitFor(() => expect(container.querySelector('.melee-hand .k-finisher')?.disabled).toBe(false));
});

it.each([['a later fight', { openingFight: false }], ['a drill with its own distance', { startDistance: 'far' }]])(
  'keeps the old opening for %s', async (_, props) => {
    const { container } = render(<App fighter="hero" seedInput={7} {...props} />);
    await screen.findByRole('button', { name: '결정' });
    expect(range(container)).toBe('원거리');
    expect(container.querySelector('.melee-hand .k-finisher')).toBeNull();
  });
