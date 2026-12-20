// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { gateMemory } from '../../src/melee/campaign/gate-memories.js';
import { StopCut } from '../../src/melee/ui/WorldLore.jsx';
import { GateMemory } from '../../src/melee/ui/GateMemory.jsx';

afterEach(cleanup);

it.each([['hero', '검집을 살핀다', '기사단'], ['liv', '흙을 걷어 낸다', '이송 기록']])(
  'lets %s investigate or pass without writing the checkpoint or bypassing the duel', (fighter, investigate, lastTitle) => {
    const run = Object.freeze({ fighter, index: 0, pending: false });
    expect(gateMemory({ ...run, failed: true }).scenes).toHaveLength(4);
    const { rerender } = render(<GateMemory run={run} />);
    const open = () => fireEvent.click(screen.getByRole('button', { name: /의 기억/ }));
    const tap = name => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));
    open();
    tap('다음'); tap('다음'); tap(investigate);
    expect(screen.getByText(gateMemory(run).scenes[2].clue)).toBeTruthy();
    tap('이전'); tap('지나간다');
    expect(screen.getByText(/◆ 나무 활/)).toBeTruthy();
    expect(screen.queryByText(new RegExp(lastTitle))).toBeNull();
    tap('돌아간다');
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<GateMemory run={{ ...run, pending: true }} />);
    open();
    expect(screen.getByRole('heading').textContent).toContain(lastTitle);
    tap('처음부터');
    expect(screen.getByText(gateMemory(run).scenes[0].title)).toBeTruthy();
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(gateMemory({ ...run, index: 1 }).scenes).toHaveLength(5);
  });

it('reading a portal over the act opening never consumes the parent cut', () => {
  const done = vi.fn();
  render(<StopCut cut={{ title: '폐허 관문' }} art="/gate" onDone={done}>
    <GateMemory run={{ fighter: 'hero', index: 0 }} intro />
  </StopCut>);
  fireEvent.click(screen.getByRole('button', { name: '검은 검사의 기억' }));
  fireEvent.click(screen.getByText('손이 먼저 기억했다'));
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: '들어간다' }));
  expect(done).toHaveBeenCalledTimes(1);
});

it('keeps both viewpoints distinct and does not assign unapproved characters a chapter', () => {
  const chapters = ['hero', 'liv'].map(fighter => gateMemory({ fighter, index: 2 }));
  expect(new Set(chapters.flatMap(c => c.scenes.map(s => s.id))).size).toBe(10);
  expect(chapters[0].scenes[3].found).toBe(chapters[1].scenes[3].found);
  expect(gateMemory({ fighter: 'sera', index: 3 })).toBeNull();
});
