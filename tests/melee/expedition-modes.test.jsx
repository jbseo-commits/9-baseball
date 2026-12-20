// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRun, failRun, openDeckCheckpoint, readDeckRun, readNamedRecipes, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { readHearth, saveHearth, settleHearth } from '../../src/melee/campaign/hearth.js';
import { Title } from '../../src/melee/ui/Premiere.jsx';

const ego = { ego: true };
const run = (hp, name) => ({ ...createRun('hero', hp, null, 'red-oath'), hp,
  recipes: [{ id: 'scarfBreak/wide@4', action: 'scarfBreak', covers: ['wide@4'], mods: [], name }] });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it('changes the selected mode independently of starting or resuming a run', () => {
  const onMode = vi.fn(), onStart = vi.fn(), onResume = vi.fn();
  const props = { onMode, onStart, onResume };
  const view = render(<Title {...props} saves={{ hero: run(56, '기본') }} />);
  expect(screen.getByRole('button', { name: '덱빌딩 모드', pressed: true })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '에고 모드' }));
  expect(onMode).toHaveBeenCalledWith(true);
  expect(onStart).not.toHaveBeenCalled();
  expect(onResume).not.toHaveBeenCalled();
  view.rerender(<Title {...props} ego />);
  expect(screen.getByRole('button', { name: '에고 모드', pressed: true })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /검은 검사 이어하기/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '게임 시작' }));
  expect(onStart).toHaveBeenCalledOnce();
});

it('preserves untagged saves, and isolates same-fighter checkpoints, conflicts, recipes and defeat', () => {
  const original = JSON.stringify(run(47, '백야'));
  localStorage.setItem('melee:deck-run:v1:hero', original);
  expect(readDeckRun('hero', ego)).toBeNull();
  const manual = openDeckCheckpoint('hero');
  const own = openDeckCheckpoint('hero', ego);
  const stale = openDeckCheckpoint('hero', ego);
  expect(saveDeckRun(run(89, '여명'), own)).toBe('saved');
  expect(localStorage.getItem('melee:deck-run:v1:hero')).toBe(original);
  expect(saveDeckRun(run(55, '삭제 금지'), stale)).toBe('conflict');
  expect(saveDeckRun(run(35, '백야'), manual)).toBe('saved');
  expect(readDeckRun('hero', ego).hp).toBe(89);
  expect(saveDeckRun(failRun(readDeckRun('hero', ego), 0), own)).toBe('saved');
  expect(readDeckRun('hero', ego)).toBeNull();
  expect(readDeckRun('hero').hp).toBe(35);
  expect(readNamedRecipes('hero', ego)[0].name).toBe('여명');
  expect(readNamedRecipes('hero')[0].name).toBe('백야');
});

it('retains independent in-memory and session recovery when the other mode saves', () => {
  const own = openDeckCheckpoint('hero', ego);
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('quota'); });
  expect(saveDeckRun(run(64, '새벽'), own)).toBe('temporary');
  expect(saveDeckRun(run(21, '밤'))).toBe('saved');
  expect(readDeckRun('hero', { ...ego, opening: true }).hp).toBe(64);
  expect(readDeckRun('hero', { opening: true }).hp).toBe(21);
  expect(sessionStorage.getItem('melee:deck-recovery:v1:hero:ego')).toBeTruthy();
  expect(saveDeckRun(readDeckRun('hero', ego), own)).toBe('saved');
  expect(sessionStorage.getItem('melee:deck-recovery:v1:hero:ego')).toBeNull();
  expect(readNamedRecipes('hero')[0].name).toBe('밤');
});

it('counts both returns if another mode finished while this battle was in progress', () => {
  const before = run(1, '백야');
  const start = readHearth('hero');
  const lose = memory => settleHearth(memory, before, failRun(before, 0), { enemy: null }, {}).memory;
  saveHearth('hero', lose(start));
  const second = lose(readHearth('hero', before, start));
  expect(second.returns).toBe(2);
  expect(second.traces[0].falls).toBe(2);
});
