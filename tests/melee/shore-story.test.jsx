// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { welcome } from '../../src/melee/campaign/hearth.js';
import { journeyEnding } from '../../src/melee/campaign/journey.js';
import { journeyShots } from '../../src/melee/ui/JourneyCuts.jsx';
import { GatePassage } from '../../src/melee/ui/GatePassage.jsx';
import { StoryPlate } from '../../src/melee/ui/StoryPlate.jsx';
import { closingVoice } from '../../src/melee/campaign/two-voices.js';

afterEach(cleanup);

const fighters = ['hero', 'liv'];
it.each(fighters)('shows the borrowed flame only once per viewing, without another reward for %s', fighter => {
  const done = vi.fn();
  const run = Object.freeze({ fighter, index: 6, pending: true });
  const { container } = render(<GatePassage run={run} released ember replay onDone={done} />);
  expect(container.querySelector('.story-plate').src).toContain('kiln-' + fighter);
  expect(container.querySelector('canvas')).toBeNull();
  expect(container.querySelector('[data-tone=letter]').textContent).toContain('연의 메모');
  expect(screen.getByText(/마지막 불씨/)).toBeTruthy();
  fireEvent.click(screen.getByText('다시 보기'));
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('돌아간다'));
  expect(done).toHaveBeenCalledOnce();
});

it.each(fighters)('keeps the live knock and the shared book independent for %s', fighter => {
  const greeting = welcome(fighter, { returns: 1, last: { won: true }, kept: [] }, { clears: 1 });
  expect(greeting).toContain(fighter === 'liv' ? '인장' : '이름');
  const second = response => journeyEnding(2, fighter, null, undefined, response).lines[1];
  expect(second('water')).toContain('물병');
  expect(second('knock')).toContain('반대편');
  expect(second()).not.toMatch(/쪽문|연이|물병/);
  for (const mode of ['deck', 'ego']) {
    const skipped = journeyEnding(2, fighter, null, { mode });
    expect(skipped.voices.wake[0][1]).not.toMatch(/쪽문|연이|물병/);
  }
  for (const clears of [1, 2, 3, 4, 9]) {
    for (const bond of [null, { returnLine: '약속' }]) {
      const ids = journeyShots({ clears, fighter, bond });
      const tale = journeyEnding(clears, fighter, bond);
      expect(tale.lines.length).toBe(ids.length);
      expect(tale.lines.join(' ')).not.toMatch(/유품/);
      expect(tale.gesture).toBeUndefined();
      for (const id of Object.keys(tale.voices ?? {})) expect(ids).toContain(id);
    }
  }
});

it.each(fighters)('anchors the word after the last exchange to the right ending for %s', fighter => {
  for (const path of [{ mode:'deck', parries:0, guards:4 }, { mode:'ego', lastUnited:true }]) {
    const lines = [1,2,3,4].map(n => closingVoice(fighter, path, n));
    expect(new Set(lines).size).toBe(4);
    expect(lines.join(' ')).not.toMatch(/저 애|칼이 떨어/);
  }
});

it('retains the moving stage if the insert fails or the scene changes', () => {
  const { container, rerender } = render(<StoryPlate place="threshold" fighter="hero" />);
  const plate = () => container.querySelector('.story-insert');
  fireEvent.load(plate().querySelector('img'));
  expect(plate().dataset.ready).toBe('true');
  rerender(<StoryPlate place="threshold" fighter="liv" />);
  expect(plate().dataset.ready).toBe('false');
  fireEvent.error(plate().querySelector('img'));
  expect(plate().dataset.ready).toBe('false');
  rerender(<StoryPlate place="landing" fighter="hero" />);
  expect(plate()).toBeNull();
});
