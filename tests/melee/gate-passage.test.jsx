// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { GatePassage } from '../../src/melee/ui/GatePassage.jsx';
import { gatePassage } from '../../src/melee/campaign/gate-passage.js';
import { saveGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { gateStoryScene, STORY_START } from '../../src/melee/campaign/gate-story.js';
import { foeName } from '../../src/melee/campaign/hearth.js';
import { ARCHER, WATCHTOWER_ARCHER } from '../../src/melee/engine/content.js';
import { passagePose } from '../../src/melee/art/gate-passage.js';

afterEach(() => { cleanup(); localStorage.clear(); });

const run = { fighter: 'hero', index: 0 };
const tap = name => fireEvent.click(screen.getByRole('button', { name }));

it('closes only the memory the reader opened and keeps the current line and focus', () => {
  const done = vi.fn();
  render(<GatePassage run={run} ego onDone={done} />);
  tap('문틈을 들여다본다');
  const invite = screen.getByRole('button', { name: '검은 검사의 기억' });
  invite.focus();
  fireEvent.click(invite);
  const memory = screen.getByRole('dialog', { name: '손이 먼저 기억했다' });
  fireEvent(memory, new Event('cancel', { cancelable: true }));
  expect(done).not.toHaveBeenCalled();
  expect(memory.isConnected).toBe(false);
  expect(document.activeElement).toBe(invite);
  expect(screen.getByRole('heading', { name: '반 바퀴도 못 가서' })).toBeTruthy();
  tap('속으로 연을 불러 본다');
  expect(Array.from(document.querySelectorAll('.passage-line b'), el => el.textContent)).toEqual(['검은 검사']);
  expect(screen.getByText(/넌 저 활을 봐 줘/)).toBeTruthy();
  tap('들어간다');
  expect(done).toHaveBeenCalledOnce();
});

it.each(['hero','liv'])('addresses %s according to the actual postern response, even after switching modes', fighter => {
  const args = { fighter, ego: true };
  const voice = response => gatePassage({ ...args, response })[0].lines[0][1];
  expect(voice()).toContain('쪽문');
  expect(voice('water')).toContain('물');
  expect(voice('knock')).toContain('똑');
  const action = gatePassage({ ...args, ego: false });
  expect(action[1].action).toMatch(/활/);
  expect(JSON.stringify(action)).not.toMatch(/목소리|속으로/);
  saveGatePrologue('completed', undefined, fighter, 'knock');
  const done = vi.fn();
  render(<GatePassage run={{ fighter, index: 0 }} ego={false} onDone={done} />);
  expect(document.querySelector('.passage-line .story-knock').closest('.passage-line').textContent).toContain(voice('knock'));
  tap('들어간다');
  expect(done).toHaveBeenCalledOnce();
});

it('shows one definite departure after the twin bells and replay never collects loot', async () => {
  const done = vi.fn();
  const plays = vi.fn();
  render(<GatePassage run={{ ...run, index: 3, pending: true }} onDone={done} onSound={plays} released replay />);
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(/문턱을 넘는다/)).toBeTruthy();
  expect(within(dialog).queryByText(/길을 이어 간다/)).toBeNull();
  tap('다시 보기');
  await waitFor(() => expect(plays).toHaveBeenCalledWith('doorOpen'));
  expect(done).not.toHaveBeenCalled();
  tap('돌아간다');
  expect(done).toHaveBeenCalledOnce();
});

it('stops the axle at the sill before the fight and lets the wheel and hand move only after the gate opens', () => {
  const closed = passagePose('approach', 0);
  const stuck = passagePose('wheel', .6);
  expect(stuck.x).toBeLessThan(closed.x);
  expect(stuck.wheel).not.toBe(closed.wheel);
  expect(passagePose('wheel', 4)).toMatchObject({ x: closed.x, gap: closed.gap, wave: false });
  const open = passagePose('release', 1.1);
  expect(open.x).toBe(closed.x);
  expect(open.gap).toBeGreaterThan(58);
  const rolls = Array.from({ length: 60 }, (_, i) => passagePose('release', i / 12));
  expect(rolls.every((p,i) => !i || p.x <= rolls[i-1].x)).toBe(true);
  expect(new Set(rolls.map(p => p.wheel)).size).toBe(6);
  expect(new Set(rolls.map(p => p.stride)).size).toBe(6);
  expect(rolls.at(-1)).toMatchObject({ wave: true, lift: 0 });
  expect(rolls.at(-1).x).toBeLessThan(300);
});

it.each(['hero', 'liv'])('keeps the freed postern archer and Yeon where %s left them', fighter => {
  const said = args => JSON.stringify(gatePassage({ fighter, ...args }));
  // Yeon walks to the big gate with the fighter, then stays there with the people.
  const met = gatePassage({ fighter, met: true });
  expect(met[0].lines[0][1]).toContain('다 왔');
  expect(gatePassage({ fighter, released: true })[0].lines[0][1]).toContain('여기 남아서');
  expect(JSON.stringify(gateStoryScene(5, STORY_START, fighter).lines)).toMatch(/같이 멈추러 가/);
  // The bow over the big gate belongs to someone else, in either way of fighting.
  for (const ego of [false, true]) {
    expect(said({ met: true, ego })).toContain('망루에서 다른 사수가');
    expect(said({ response: 'knock', ego })).toContain('망루에서 다른 사수가');
    expect(said({ ego })).not.toMatch(/다른 사수|쪽문 사수/);
  }
});

it('names the first foe of the expedition as the watchtower archer', () => {
  expect(foeName({ enemy: null })).toBe(WATCHTOWER_ARCHER);
  expect(WATCHTOWER_ARCHER).not.toBe(ARCHER.name);
});
