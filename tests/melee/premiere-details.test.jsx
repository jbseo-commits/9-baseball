// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Roster } from '../../src/melee/ui/Premiere.jsx';
import { fighterFor } from '../../src/melee/engine/index.js';

afterEach(cleanup);

it('keeps descriptions inside the deck disclosure while each playable weapon and style stay visible', () => {
  const onSelect = vi.fn();
  const hero = fighterFor('hero');
  const { container } = render(<Roster fighter={hero} onSelect={onSelect} />);
  const detail = container.querySelector('details');
  const caption = container.querySelector('.premiere-actor-caption');
  expect(detail.open).toBe(false);
  expect(detail.contains(screen.getByText(hero.description))).toBe(true);
  expect(caption.textContent).toContain(hero.weapon);
  expect(caption.textContent).toContain(hero.style);
  expect(caption.textContent).toContain(hero.hook);
  fireEvent.click(detail.querySelector('summary'));
  expect(detail.open).toBe(true);
  expect(detail.querySelector('h2').textContent).toBe(hero.deckName);
  expect(onSelect).not.toHaveBeenCalled();
});
