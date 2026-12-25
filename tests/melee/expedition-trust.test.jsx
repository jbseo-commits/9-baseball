// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRun, readDeckRun, routeOptions, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { readKeptTrust, settleTrust } from '../../src/melee/campaign/kept-trust.js';
import { createBattle } from '../../src/melee/engine/battle.js';
import Expedition from '../../src/melee/ui/Expedition.jsx';

const seen = vi.hoisted(() => []);
// 전투 하나의 결과만 돌려주는 대역: 원정이 신뢰를 어떻게 싣고 저장하는지만 본다.
vi.mock('../../src/melee/ui/App.jsx', () => ({ default: ({ trust, onVictory, onDefeat, fighter }) => {
  seen.push(trust);
  const state = { ...createBattle(3, { fighter, fatigue: false, expeditionDeck: ['assist', 'assist', 'assist'] }) };
  const signal = { refusals: [], understanding: 0, united: false, scar: null, trust: .45 };
  return <>
    <button onClick={() => onVictory({ ...state, phase: 'won' }, signal)}>이김</button>
    <button onClick={() => onDefeat({ ...state, phase: 'lost', player: { ...state.player, hp: 0 } }, { ...signal, trust: undefined })}>짐</button>
  </>;
} }));

const routed = run => { const [road] = routeOptions(run); return road ? { ...run, route: { ...run.route, [run.index + 1]: road } } : run; };
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); seen.length = 0; });
async function enter(run, ego) {
  saveDeckRun(routed(run), { fighter: 'hero', ego });
  window.history.replaceState(null, '', '?fighter=hero&ego=' + (ego ? 1 : 0));
  render(<Expedition fighter="hero" ego={ego} onExit={vi.fn()} onRoute={vi.fn()} />);
  const go = await screen.findByRole('button', { name: /^싸운다/, hidden: true });
  await waitFor(() => expect(go.disabled).toBe(false));
  fireEvent.click(go);
  await screen.findByText('이김');
}

it('이긴 전투의 신뢰는 원정에 저장되고 다음 전투의 시작값이 된다', async () => {
  settleTrust('hero', true, .6);
  const run = createRun('hero', 7, null, 'red-oath');
  await enter({ ...run, trust: .2 }, true);
  expect(seen.at(-1)).toBe(.2);
  fireEvent.click(screen.getByText('이김'));
  await waitFor(() => expect(readDeckRun('hero', { ego: true }).trust).toBe(.45));
  expect(readKeptTrust('hero')).toBe(0); // 완주 몫은 이 원정에 실렸다: 포기하고 되살릴 수 없다
});

it('지면 원정과 함께 신뢰도 처음으로 돌아간다', async () => {
  settleTrust('hero', true, .6);
  expect(readKeptTrust('hero')).toBe(.3);
  await enter({ ...createRun('hero', 7, null, 'red-oath'), trust: .3 }, true);
  fireEvent.click(screen.getByText('짐'));
  await waitFor(() => expect(readKeptTrust('hero')).toBe(0));
});

it('덱빌딩 원정에는 신뢰가 없다', async () => {
  await enter(createRun('hero', 7, null, 'red-oath'), false);
  expect(seen.at(-1)).toBe(0);
  fireEvent.click(screen.getByText('이김'));
  await waitFor(() => expect(readDeckRun('hero').pending).toBeTruthy());
  expect(readDeckRun('hero').trust).toBeUndefined();
});
