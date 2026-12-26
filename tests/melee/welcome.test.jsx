// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Welcome from '../../src/melee/ui/Welcome.jsx';
import { createRun, openDeckCheckpoint, readDeckMeta, saveDeckMeta, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { saveHearth } from '../../src/melee/campaign/hearth.js';
import { saveGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { rememberEgoGate } from '../../src/melee/campaign/ego-gate.js';
import { saveRoute } from '../../src/melee/campaign/route.js';
import { settleTrust } from '../../src/melee/campaign/kept-trust.js';
import { Title } from '../../src/melee/ui/Premiere.jsx';
import { isNewcomer, markIntroSeen, rememberKnown } from '../../src/melee/campaign/world-lore.js';

beforeEach(() => { localStorage.clear(); sessionStorage.setItem('melee-title-intro-seen', '1'); });
afterEach(cleanup);

it('처음 켠 사람에게는 시작하기 하나만 크게 보인다', () => {
  const onWelcome = vi.fn(), onKnown = vi.fn();
  render(<Title newcomer onMode={() => {}} onTrial={() => {}} onStart={() => {}} onStory={() => {}} onWelcome={onWelcome} onKnown={onKnown} />);
  expect(screen.queryByRole('button', { name: /에고 모드|덱빌딩 모드|오늘의 시련|전투 시연/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /시작하기/ }));
  fireEvent.click(screen.getByRole('button', { name: '해 본 적 있어요' }));
  expect(onWelcome).toHaveBeenCalledOnce();
  expect(onKnown).toHaveBeenCalledOnce();
});

it('환영은 게임 말을 쓰지 않고 네 장 만에 고른 대로 시작한다', () => {
  const onDone = vi.fn();
  const { container } = render(<Welcome onDone={onDone} onLeave={() => {}} />);
  const plain = () => expect(container.textContent).not.toMatch(/덱|패링|에고|원정|가드|기력/);
  plain(); fireEvent.click(screen.getByRole('button', { name: '다음' }));
  plain(); fireEvent.click(screen.getByRole('button', { name: '알겠어요' }));
  plain(); fireEvent.click(screen.getByRole('button', { name: /지켜보며 한마디씩/ }));
  plain(); fireEvent.click(screen.getByRole('button', { name: /리브/ }));
  expect(onDone).toHaveBeenCalledExactlyOnceWith(true, 'liv');
});

it('배운 기록이 남기 전까지는 처음 온 사람이다', () => {
  expect(isNewcomer()).toBe(true);
  markIntroSeen(false); // 첫 장면만 보고 껐다
  markIntroSeen(true);
  expect(isNewcomer()).toBe(true);
  rememberKnown();
  expect(isNewcomer()).toBe(false);
});

it.each([
  ['원정', () => saveDeckRun(createRun('hero', 1, null, 'red-oath'), openDeckCheckpoint('hero'))],
  ['에고 원정', () => saveDeckRun(createRun('liv', 1, null, 'thorn-reap'), openDeckCheckpoint('liv', { ego: true }))],
  ['보스를 넘은 기록', () => saveDeckMeta({ ...readDeckMeta('hero'), acts: 1 })],
  ['연과의 기억', () => saveHearth('liv', { returns: 1, kept: [], last: null })],
  ['덱빌딩 1장', () => saveGatePrologue('completed', undefined, 'hero', 'knock')],
  ['에고 1장', () => rememberEgoGate('hero', 'knock', 'held')],
  ['지도 전투', () => saveRoute({ victories: { BELL: ['BELL-N01'] }, region: 0 })],
  ['남은 신뢰', () => settleTrust('hero', true, .5)],
])('%s 기록이 있으면 아는 사람이다', (_, record) => {
  record();
  expect(Object.keys(localStorage).length).toBeGreaterThan(0);
  expect(isNewcomer()).toBe(false);
});
