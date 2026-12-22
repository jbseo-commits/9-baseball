// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { REGIONS, ENEMIES } from '../../src/melee/campaign/route.js';
import { hearthEntry, memoryCut } from '../../src/melee/campaign/hearth.js';
import { stopCut } from '../../src/melee/campaign/world-lore.js';
import { StopCut } from '../../src/melee/ui/WorldLore.jsx';

const roads = [['KILN','REEL','KITE','SCRIPT','GLASS'],['ASH','ROOT','TIDE','NAIL']];
function arrival(id, fighter, returns = 0, kept = []) {
  const act = roads.findIndex(place => place.includes(id)) + 1;
  const stop = { act, index: 0, region: REGIONS.find(r => r.id === id) };
  const base = stopCut(stop, null, {}, fighter);
  const cut = memoryCut(base, { returns, kept, last: null }, stop, act === 1 ? 4 : 7, {}, fighter);
  return { base, cut };
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each(['hero','liv'])('keeps the local cause, a past promise and the next objective separate for %s', fighter => {
  const seen = new Set();
  for (const id of roads.flat()) {
    const { base, cut } = arrival(id, fighter, 2, ['shelter','passage']);
    const lit = roads[1].includes(id);
    expect(cut.lines).toEqual(base.lines);
    expect(cut.road.lit).toBe(lit);
    expect(cut.road.speaker).toBe(fighter === 'hero' ? '검은 검사' : '리브');
    expect(cut.road.voice).toMatch(lit ? /다리|첫 종/ : /가마|불씨/);
    expect(cut.road.voice).not.toBe(arrival(id, fighter === 'hero' ? 'liv' : 'hero').cut.road.voice);
    expect(cut.road.voice.length).toBeLessThanOrEqual(56);
    expect(cut.road.detail.length).toBeLessThanOrEqual(52);
    expect(cut.road.detail + cut.road.voice).not.toMatch(/대답을 기다|되돌려|네 이름|끝났다|세 번째/);
    seen.add(cut.road.detail);
    expect(base.note).toBeUndefined();
    if (lit) expect(cut.note).toContain('다리');
    else expect(cut.note).toBe(hearthEntry('passage', fighter).letter);
    expect(arrival(id, fighter, 1).cut.note).toBeTruthy();
  }
  expect(seen.size).toBe(9);
});

it('shows the encounter itself in one step, with a separate reading surface for all the lines', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { cut } = arrival('KILN', 'liv', 1, ['shelter']);
  const done = vi.fn();
  render(<StopCut cut={cut} art="/kiln.webp" onDone={done} />);
  const dialog = screen.getByRole('dialog', { name: cut.title });
  const go = within(dialog).getByRole('button', { name: '들어간다' });
  expect(go).toBe(document.activeElement);
  expect(dialog.textContent).toContain(cut.road.voice);
  expect(dialog.textContent).not.toContain(cut.lines[0]);
  const book = within(dialog).getByRole('button', { name: /지도/ });
  fireEvent.click(book);
  for (const phrase of [...cut.lines, cut.goal.why, ...cut.goal.voice, cut.note]) expect(dialog.textContent).toContain(phrase);
  fireEvent.click(within(dialog).getByText(cut.lines[1]));
  expect(done).not.toHaveBeenCalled();
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(dialog.textContent).toContain(cut.road.voice);
  expect(book).toBe(document.activeElement);
  fireEvent.click(go);
  expect(done).toHaveBeenCalledOnce();
});

it('keeps the story of the road out of the boss dialogue and legacy rosters', () => {
  for (const [act,enemy] of ['BELL-B01','KILN-B01','ASH-B01'].entries()) {
    expect(stopCut({ act, endOfAct: true, enemy }, ENEMIES[enemy], {}, 'hero').road).toBeUndefined();
  }
  expect(arrival('TIDE', 'sera').cut.road).toBeUndefined();
});

it.each([
  ['hero', 'KILN', '빗금'], ['liv', 'KILN', '이송 수레'],
  ['hero', 'ASH', '검의 문양'], ['liv', 'ASH', '이송 기록'],
])('brings the %s clue into the visible %s arrival, before opening the map', (fighter, id, clue) => {
  const { cut } = arrival(id, fighter);
  render(<StopCut cut={cut} onDone={() => {}} />);
  expect(document.querySelector('.road-dialogue .voice-ink').textContent).toContain(clue);
});

it.each(['hero','liv'])('gives only %s a spoken line at the kiln and keeps the mother silent', fighter => {
  const enemy = 'KILN-B01';
  const cut = stopCut({ act:1, endOfAct:true, enemy }, ENEMIES[enemy], {}, fighter);
  const { container } = render(<StopCut cut={cut} onDone={vi.fn()} />);
  expect(container.querySelectorAll('.story-voice')).toHaveLength(1);
  expect(container.querySelector('.world-cut-speech').dataset.tone).toBe(fighter);
  expect(container.querySelector('.world-cut-gesture').textContent).toBe(cut.reply[1]);
});
