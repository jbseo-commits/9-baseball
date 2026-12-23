// @vitest-environment happy-dom
import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { entranceCamera, entranceSounds, hasEntrance, nameAt, placement, revealAt, revealed } from '../../src/melee/art/boss-entrance.js';
import { bossCut } from '../../src/melee/campaign/world-lore.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { StopCut } from '../../src/melee/ui/WorldLore.jsx';

const BOSSES = [['BELL-B01', 0], ['KILN-B01', 1], ['ASH-B01', 2]];
const ASPECTS = [16 / 9, 800 / 360, 4 / 3, 360 / 450, 320 / 290];

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

it.each(BOSSES)('%s: 카메라는 가까이서 시작해 한 번만 물러나고 배경 밖을 보여 주지 않는다', id => {
  for (const aspect of ASPECTS) {
    let last = Infinity;
    const near = entranceCamera(id, revealAt(id), aspect).z;
    for (let t = revealAt(id); t <= nameAt(id) + 500; t += 20) {
      const { x, y, z } = entranceCamera(id, t, aspect), hh = 135 / z, hw = hh * aspect;
      expect(z).toBeLessThanOrEqual(last + 1e-9);
      last = z;
      expect(y - hh).toBeGreaterThanOrEqual(-1e-6); expect(y + hh).toBeLessThanOrEqual(270 + 1e-6);
      expect(x - hw).toBeGreaterThanOrEqual(-1e-6); expect(x + hw).toBeLessThanOrEqual(480 + 1e-6);
    }
    expect(near / last).toBeGreaterThan(2);
    expect(entranceCamera(id, nameAt(id), aspect).u).toBe(1);
  }
});

it.each(BOSSES)('%s: 다 물러나면 주인공과 보스가 모두 화면 안에 있고 보스가 더 크다', id => {
  for (const aspect of ASPECTS) {
    const { boss, hero } = placement(id, aspect < 1.2), { x, z } = entranceCamera(id, 9999, aspect), hw = 135 / z * aspect;
    expect(hero.x - 24).toBeGreaterThan(x - hw);
    expect(boss.x + 128 * boss.size).toBeLessThan(x + hw);
    expect(boss.size).toBeGreaterThan(hero.size);
  }
});

it.each(BOSSES)('%s: 소리와 드러남이 이름보다 먼저다', id => {
  expect(revealed(id, revealAt(id))).toBe(0);
  expect(revealed(id, nameAt(id))).toBe(1);
  for (const [at] of entranceSounds(id)) expect(at).toBeLessThan(nameAt(id));
  expect(nameAt(id)).toBeLessThan(4500);
});

const open = (id, act0, props) => render(<StopCut cut={bossCut({ act: act0, enemy: id }, ENEMIES[id], 'hero')} fighter="hero" {...props} />);

it.each(BOSSES)('%s: 첫 누름은 글까지 건너뛰고 버튼은 언제든 전투로 보낸다', (id, floor) => {
  const done = vi.fn(), { container } = open(id, floor, { onDone: done });
  const dialog = container.querySelector('.boss-entrance');
  expect(dialog.dataset.told).toBe('false');
  fireEvent.click(dialog.querySelector('canvas'));
  expect(dialog.dataset.told).toBe('true');
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(dialog.querySelector('.world-cut-next'));
  expect(done).toHaveBeenCalledOnce();
  cleanup();
  const again = vi.fn(), second = open(id, floor, { onDone: again }).container;
  fireEvent.click(second.querySelector('.world-cut-next'));
  expect(again).toHaveBeenCalledOnce();
});

it('그림이 오지 않아도 이름과 대사는 나온다', () => {
  const { container } = open('KILN-B01', 1, { onDone: vi.fn() });
  act(() => vi.advanceTimersByTime(2700));
  expect(container.querySelector('.boss-entrance').dataset.told).toBe('true');
});

it('등장 장면이 없는 적은 이전 화면을 그대로 쓴다', () => {
  expect(hasEntrance('KITE-B01')).toBe(false);
  expect(hasEntrance('toString')).toBe(false);
  const { container } = render(<StopCut cut={{ kicker: '', title: '길', lines: ['길.'] }} onDone={vi.fn()} />);
  expect(container.querySelector('.boss-entrance')).toBeNull();
});
