// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRun, readDeckRun, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import Expedition from '../../src/melee/ui/Expedition.jsx';
import { RouteMap } from '../../src/melee/ui/RouteMap.jsx';

vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, close() {} }),
}));

afterEach(() => { cleanup(); localStorage.clear(); });

it('lets a player leave a preview and rest on the map without spending the elite fight', async () => {
  const run = { ...createRun('sera', 11), index: 2, hp: 45 };
  saveDeckRun(run);
  const { container, unmount } = render(<Expedition fighter="sera" seed={11} />);
  const detour = () => screen.getByRole('button', { name: /전투 전 야영지/ });
  const options = () => within(screen.getByRole('group', { name: '보상 종류' }));
  expect(container.querySelectorAll('.route-map-lines .is-detour')).toHaveLength(2);
  fireEvent.click(detour());
  // 모닥불 (가안 2026-12-18): the camp is one campfire place with three services, not three roads
  expect(container.querySelectorAll('.camp-roads path')).toHaveLength(0);
  expect(container.querySelector('.camp-fire')).toBeTruthy();
  expect(options().getAllByRole('button')).toHaveLength(3);
  fireEvent.click(options().getByRole('button', { name: /^단련/ }));
  expect(screen.getByRole('group', { name: '단련할 카드' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /돌아가기/ }));
  expect(readDeckRun('sera').camps).toBeUndefined();
  fireEvent.click(detour());
  fireEvent.click(options().getByRole('button', { name: /^휴식/ }));
  expect(readDeckRun('sera').hp).toBe(45);
  fireEvent.click(screen.getByRole('button', { name: '회복하기' }));
  expect(readDeckRun('sera')).toMatchObject({ hp: 75, index: 2, pending: false,
    camps: { 2: { when: 'early', action: 'rest' } } });
  unmount();
  render(<Expedition fighter="sera" seed={11} />);
  expect(screen.getByRole('img', { name: '1막 · 휴식' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /전투 전 야영지/ })).toBeNull();
  expect(await screen.findByRole('button', { name: '싸운다' })).toBeTruthy();
});

it('shows visited branches on the completed journey and leaves a skipped camp off the road', () => {
  const run = { ...createRun('hero', 22, null, 'red-oath'), index: 9, finished: true,
    camps: { 2: { when: 'early', action: 'upgrade' }, 5: { when: 'late', action: 'remove' }, 8: { when: 'late', action: 'skip' } } };
  const { container } = render(<RouteMap mode="end" run={run} schedule={expeditionBattles(run.seed, run)} />);
  expect(screen.getByRole('img', { name: '1막 · 단련' })).toBeTruthy();
  expect(screen.getByRole('img', { name: '2막 · 덜어내기' })).toBeTruthy();
  expect(container.querySelectorAll('.route-camp-pin')).toHaveLength(2);
  expect(container.querySelectorAll('.route-map-lines .is-done')).toHaveLength(12);
});
