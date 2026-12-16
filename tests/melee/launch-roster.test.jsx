// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Roster } from '../../src/melee/ui/Premiere.jsx';
import { fighterFor, FIGHTERS } from '../../src/melee/engine/fighters.js';
import { lockedEntry, PLAYABLE, playableSaves } from '../../src/melee/campaign/launch-roster.js';

afterEach(cleanup);

it('keeps all five portraits and saves but only opens the two release fighters', () => {
  const onSelect = vi.fn();
  const { container } = render(<Roster fighter={fighterFor('hero')} onSelect={onSelect} />);
  const all = [...container.querySelectorAll('.premiere-options button')];
  expect(all.map(b => b.dataset.fighter)).toEqual(['hero', 'liv', 'karna', 'sera', 'ines']);
  expect(all.filter(b => !b.disabled).map(b => b.dataset.fighter)).toEqual(['hero', 'liv']);
  for (const button of all.filter(b => b.disabled)) {
    expect(button.getAttribute('aria-label')).toContain('잠김');
    button.click();
  }
  expect(onSelect).not.toHaveBeenCalled();
  all[1].click();
  expect(onSelect).toHaveBeenCalledWith('liv');
  expect(FIGHTERS).toHaveLength(5);
  expect(PLAYABLE.map(f => f.id)).toEqual(['hero', 'liv']);
});

it('does not read a locked save when selecting the last playable expedition', () => {
  const read = vi.fn(id => id === 'hero' ? null : { fighter: id });
  expect(playableSaves(read)).toEqual({ liv: { fighter: 'liv' } });
  expect(read.mock.calls).toEqual([['hero'], ['liv']]);
});

it.each(['karna', 'sera', 'ines'])('blocks deep links before a new run can replace another save (%s)', id => {
  for (const path of ['run=new', 'run=1', 'trial=1', 'exchange=6', 'map', 'tutorial', 'sockets=1', 'duel', 'fight=gate']) {
    expect(lockedEntry(new URLSearchParams(path + '&fighter=' + id))).toBe(true);
  }
  expect(lockedEntry(new URLSearchParams('finalDeck=' + id + '&fighter=hero'))).toBe(true);
});

it('checks the instructor even if a permitted character is named on the link', () => {
  for (const kind of ['shieldRush', 'shieldHold', 'emberHew', 'haftBrace', 'crossRiposte', 'shadowStep']) {
    expect(lockedEntry(new URLSearchParams('fighter=hero&technique=' + kind))).toBe(true);
  }
  expect(lockedEntry(new URLSearchParams('fighter=liv&exchange=ash'))).toBe(true);
  for (const kind of ['scarfBreak', 'ironPoint', 'hookReap', 'hookBind']) {
    expect(lockedEntry(new URLSearchParams('technique=' + kind))).toBe(false);
  }
  for (const path of ['exchange=5', 'trial=1', 'fighter=liv&run=new', 'fighter=hero&run=1', 'finalDeck=hero', 'finalDeck=liv']) {
    expect(lockedEntry(new URLSearchParams(path))).toBe(false);
  }
});

it('opens the roster from a locked new-run link without switching save slots', async () => {
  const previous = location.href;
  const saved = 'melee:deck-run:v1:sera';
  localStorage.setItem(saved, 'existing locked slot');
  history.replaceState(null, '', '/melee.html?run=new&fighter=sera&seed=27&lang=ko');
  // Let Testing Library own the root so the real entry can be unmounted cleanly.
  vi.doMock('react-dom/client', () => ({ createRoot: () => ({ render }) }));
  try {
    await import('../../src/melee/main.jsx');
    const roster = document.querySelector('.premiere-roster');
    expect(roster?.dataset.fighter).toBe('hero');
    expect(roster.querySelector('[data-fighter="sera"]').disabled).toBe(true);
    expect(location.search).toBe('?lang=ko');
    expect(localStorage.getItem(saved)).toBe('existing locked slot');
    expect(localStorage.getItem('melee:deck-run:v1:hero')).toBeNull();
    expect(localStorage.getItem('melee:deck-run:v1:liv')).toBeNull();
  } finally {
    vi.doUnmock('react-dom/client');
    history.replaceState(null, '', previous);
    localStorage.removeItem(saved);
  }
});
