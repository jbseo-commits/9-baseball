// @vitest-environment happy-dom
import React from 'react';
import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { filmFor, isBoss, rememberFilm } from '../../src/melee/art/cinema.js';
import { Cinema } from '../../src/melee/ui/Cinema.jsx';
import { compileTurn } from '../../src/melee/stage/timeline.js';

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

it('gives ordinary enemies the thorns and bosses the moon or the chain, in full only once', () => {
  expect(['BELL-N01', 'KILN-E02', undefined].map(isBoss)).toEqual([false, false, false]);
  expect(isBoss('ASH-B01')).toBe(true);
  expect(filmFor('hero', 'BELL-N01')).toMatchObject({ id: 'hero-thorn', short: false });
  expect(filmFor('hero', 'BELL-B01').id).toBe('hero-moon');
  expect(filmFor('liv', 'BELL-N01').id).toBe('liv-thorn');
  expect(filmFor('liv', 'BELL-B01').id).toBe('liv-chain');
  expect(filmFor('sera', 'BELL-N01')).toBeNull();
  rememberFilm('hero-thorn'); rememberFilm('hero-thorn');
  expect(filmFor('hero', 'BELL-N01').short).toBe(true);
  expect(filmFor('hero', 'BELL-B01').short).toBe(false); // 다른 컷신은 아직 처음이다
  localStorage.setItem('melee:cinema-seen:v1', '{broken');
  expect(filmFor('hero', 'BELL-N01').short).toBe(false);
});

it('ships every film small enough to fetch during a fight, with cues inside its length', () => {
  const dir = 'assets/melee/cinema/', files = fs.readdirSync(dir);
  expect(files).toHaveLength(8);
  for (const f of files) expect(fs.statSync(dir + f).size, f).toBeLessThan(1.4 * 1024 * 1024);
  for (const [who, foe] of [['hero', 'x'], ['hero', 'A-B01'], ['liv', 'x'], ['liv', 'A-B01']]) for (const again of [[], ['hero-thorn', 'hero-moon', 'liv-thorn', 'liv-chain']]) {
    const film = filmFor(who, foe, again), times = film.sounds.map(s => s[0]);
    expect(film.url).toContain(film.id);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.at(-1)).toBeLessThan(film.short ? 2.9 : 7.5);
  }
});

const finish = (enemyHp, extra) => compileTurn([{ type: 'shot', index: 0, zone: 4, kind: 'parry', precise: true, finisher: true, playerDamage: 0, enemyDamage: 40, playerHp: 80, enemyHp }], { overlap: true, ...extra }).cues;

it('plays only on the finisher that ends the fight, before the blow lands, and never with reduced motion', () => {
  const cues = finish(0, { cinema: true, bellCut: true }), film = cues.find(c => c.type === 'cinema');
  expect(film.t).toBeLessThan(cues.find(c => c.type === 'number' && c.tone === 'finisher').t);
  expect(cues.some(c => c.type === 'finisherCutIn')).toBe(false); // 종 컷과 겹치지 않는다
  for (const other of [finish(12, { cinema: true }), finish(0, {}), finish(0, { cinema: true, reducedMotion: true })]) expect(other.some(c => c.type === 'cinema')).toBe(false);
});

function show(play = () => Promise.resolve()) {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const onEnd = vi.fn();
  const view = render(<Cinema film={{ id: 'hero-thorn', src: 'blob:x', back: '#000', sounds: [] }} onEnd={onEnd} />);
  return { onEnd, view };
}
const settle = ms => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

it('ends once by itself, by a tap, by a key or by the button', async () => {
  const ways = [v => fireEvent(v.container.querySelector('video'), new Event('ended')), v => fireEvent.pointerDown(v.container.firstChild),
    () => fireEvent.keyDown(window, { key: ' ' }), () => fireEvent.click(screen.getByRole('button', { name: '넘기기' }))];
  for (const way of ways) {
    const { onEnd, view } = show();
    await settle(300);
    expect(onEnd).not.toHaveBeenCalled();
    act(() => { way(view); way(view); });
    await settle(200);
    expect(onEnd).toHaveBeenCalledTimes(1);
    cleanup();
  }
});

it('never traps the fight when the film is refused or stalls', async () => {
  const refused = show(() => Promise.reject(new Error('NotAllowedError')));
  await settle(200);
  expect(refused.onEnd).toHaveBeenCalledTimes(1);
  cleanup();
  const stalled = show(() => new Promise(() => {}));
  await settle(2700);
  expect(stalled.onEnd).toHaveBeenCalledTimes(1);
});
