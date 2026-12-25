// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '../../src/melee/art/fighters.js';
import App from '../../src/melee/ui/App.jsx';

// Drive the real timeline manually to inspect the interval between impact
// and the next hand. Skipping still emits the stage's state cues.
const playback = vi.hoisted(() => ({}));
vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    constructor(_, { onCue }) { playback.send = onCue; }
    async init() {}
    showState() {}
    setPlan() {}
    setMarksHidden() {}
    setSpeed() {}
    until() { return 1; }
    retarget(script) { playback.cues = script.cues; }
    setMuted() {}
    play(script) {
      playback.cues = script.cues;
      return new Promise(resolve => { playback.finish = resolve; });
    }
    skip() {
      playback.cues.filter(c => c.type === 'hp').forEach(playback.send);
      playback.finish();
    }
    destroy() {}
  },
}));
vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));
afterEach(cleanup);

async function resolveShortDeck() {
  const { container } = render(<App fighter="hero" seedInput={53} expeditionDeck={['quickCut', 'wide', 'precise']} />);
  fireEvent.click(await screen.findByRole('button', { name: '결정' }));
  return container;
}

it('keeps the active shot visible, then reports the reshuffle cost only at the HP meter', async () => {
  const ui = await resolveShortDeck();
  const status = ui.querySelector('.s-hero [role=status]');
  const strip = ui.querySelector('.volley-strip.is-replay');
  expect(strip.hasAttribute('data-resolved')).toBe(false);
  const [impact, cost] = playback.cues.filter(c => c.type === 'hp').slice(-2);
  act(() => {
    playback.cues.filter(c => c.type === 'contact').forEach(playback.send);
    playback.send(impact);
  });
  expect(strip.hasAttribute('data-resolved')).toBe(true);
  expect(ui.querySelector('.melee-contact')).toBeTruthy();
  expect(playback.cues.some(c => c.type === 'label' && c.text.includes('피로'))).toBe(false);
  expect(cost.fatigue).toBe(impact.player - cost.player);
  expect(status.textContent).toBe('');
  act(() => playback.send(cost));
  expect(ui.querySelector('.melee-contact')).toBeNull();
  expect(status.textContent).toContain('덱을 다시 섞음 · 피로 −' + (impact.player - cost.player));
  expect(status.textContent).toContain('남은 체력 ' + cost.player);
  expect(parseInt(ui.querySelector('.s-hero .melee-hp-bar span').textContent)).toBe(cost.player);
  await act(async () => playback.finish());
  expect(ui.querySelector('.volley-strip[data-resolved]')).toBeNull();
  expect(status.textContent).toContain('피로');
});

it('keeps the cost after skipping and clears it when committing a new plan', async () => {
  const ui = await resolveShortDeck();
  const [impact, cost] = playback.cues.filter(c => c.type === 'hp').slice(-2);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '넘기기' })); });
  expect(ui.querySelector('.s-hero').dataset.fatigue).toBe(String(impact.player - cost.player));
  fireEvent.click(screen.getByRole('button', { name: '결정' }));
  expect(ui.querySelector('.s-hero[data-fatigue]')).toBeNull();
  await act(async () => playback.finish());
});
