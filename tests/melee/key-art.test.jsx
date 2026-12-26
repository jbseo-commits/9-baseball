// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MOODS, deckVisual, keyFigure, moodOf, moodSheet, restingMood } from '../../src/melee/art/key-art.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { fighterFor } from '../../src/melee/engine/index.js';
import { MoodFace } from '../../src/melee/ui/KeyArt.jsx';
import { Roster } from '../../src/melee/ui/Premiere.jsx';

afterEach(() => { cleanup(); vi.useRealTimers(); });

it('has a painting for every pose and every deck of both fighters, and none pretended for the rest', () => {
  for (const id of ['hero', 'liv']) {
    for (const view of ['stand', 'back', 'win']) expect(keyFigure(id, view)).toBeTruthy();
    expect(moodSheet(id)).toBeTruthy();
    const visuals = doctrinesFor(id).map(d => deckVisual(d.id));
    expect(visuals.every(Boolean)).toBe(true);
    expect(new Set(visuals).size).toBe(visuals.length); // 덱마다 다른 그림
  }
  expect(keyFigure('sera', 'stand')).toBeNull();
});

it('reads the fight on her face', () => {
  expect(moodOf({ type: 'contact', kind: 'parry' })).toBe('smile');
  expect(moodOf({ type: 'contact', kind: 'guard' })).toBe('calm');
  expect(moodOf({ type: 'contact', kind: 'hit' })).toBe('surprise');
  expect(moodOf({ type: 'contact', kind: 'parry', finisher: true })).toBe('anger');
  expect(moodOf({ type: 'blackout' })).toBe('anger');
  expect(moodOf({ type: 'hp' })).toBeNull();
  expect(restingMood(80, 100)).toBe('calm');
  expect(restingMood(30, 100)).toBe('pain');
  expect(restingMood(5, 100, 'won')).toBe('smile');
  const shown = MOODS.map(mood => render(<MoodFace fighter="liv" mood={mood} />).container.querySelector('.mood-face').style.backgroundPositionX);
  expect(new Set(shown).size).toBe(6);
});

it('falls back to the old portrait for a fighter without moods', () => {
  render(<MoodFace fighter="sera"><img alt="예전 얼굴" /></MoodFace>);
  expect(screen.getByAltText('예전 얼굴')).toBeTruthy();
});

it('turns to look back before leaving once, and leaves at once on a second press', () => {
  vi.useFakeTimers();
  const go = vi.fn();
  const view = () => render(<Roster fighter={fighterFor('hero')} ego={false} onSelect={() => {}} onBack={() => {}} onPrologue={go} onExpedition={go} />);
  const first = view();
  const press = () => fireEvent.click(document.querySelector('.premiere-primary'));
  expect(document.querySelector('.key-figure').dataset.view).toBe('stand');
  press();
  expect(document.querySelector('.key-figure').dataset.view).toBe('back');
  expect(go).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(800); });
  expect(go).toHaveBeenCalledTimes(1);
  first.unmount();
  view();
  press(); press();
  expect(go).toHaveBeenCalledTimes(2);
  act(() => { vi.advanceTimersByTime(800); });
  expect(go).toHaveBeenCalledTimes(2); // 기다리던 것이 뒤늦게 또 가지 않는다
});
