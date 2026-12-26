// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ARROWS } from '../../src/melee/campaign/welcome-story.js';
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

it('심장을 골라 두드리고, 화살을 막고, 고른 대로 문 앞에 선다', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  try {
    const onDone = vi.fn(), pass = ms => act(() => { vi.advanceTimersByTime(ms); });
    const { container } = render(<Welcome onDone={onDone} onLeave={() => {}} />);
    const plain = () => expect(container.textContent).not.toMatch(/덱|패링|에고|원정|가드|기력/);
    const scene = () => container.querySelector('.welcome-scene');
    plain(); fireEvent.click(screen.getByRole('button', { name: /조심스러운 심장/ }));
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: '심장을 두드린다' })); // 더 두드려도 괜찮다
    pass(1600); plain(); const water = () => container.querySelector('.welcome-eyes');
    fireEvent.click(water()); expect(container.textContent).not.toMatch(/내\s얼굴이 아니다/); // 앞이 흐릴 때는 아직 모른다
    pass(2400); plain(); fireEvent.click(screen.getByRole('button', { name: '물을 건드린다' }));
    expect(container.textContent).toMatch(/내\s얼굴이 아니다/); expect(container.textContent).toMatch(/리브/);
    fireEvent.click(water()); expect(water()).toBeTruthy(); // 연달아 두 번 눌러도 이름을 놓치지 않는다
    pass(800); fireEvent.click(water());
    for (const early of [false, true]) {
      fireEvent.click(scene()); expect(scene().dataset.state).toBe('aim'); // 아직 놓지 않은 화살
      if (early) while (scene().dataset.state === 'aim') pass(20);
      else { pass(9000); expect(scene().dataset.state).toBe('held'); } // 누를 때까지 기다린다
      fireEvent.click(scene()); pass(2500);
      expect(scene().dataset.state).toBe('done');
      expect(screen.getByText(early ? '완벽해요!' : '막았어요!')).toBeTruthy();
      plain(); fireEvent.click(scene());
    }
    plain(); fireEvent.click(screen.getByRole('button', { name: /말을 걸어 본다/ })); fireEvent.click(screen.getByRole('button', { name: /손을 빌린다/ })); pass(1200); // 먼저 고른 것만 듣는다
    fireEvent.click(screen.getByRole('button', { name: '소리 나는 문으로 가 본다' }));
    expect(onDone).toHaveBeenCalledExactlyOnceWith(true, 'liv');
  } finally { vi.useRealTimers(); }
});

it('환영에서 전사는 아직 나를 모른다', () => {
  for (const arrows of Object.values(ARROWS)) for (const { say } of arrows) expect(say).not.toMatch(/너|네가|네 |누구/);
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
