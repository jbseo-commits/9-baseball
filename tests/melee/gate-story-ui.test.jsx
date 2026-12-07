// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import GateTutorial from '../../src/melee/ui/GateTutorial.jsx';
import { readGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { createGatePractice, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';

vi.mock('../../src/melee/audio.js', () => ({ createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }) }));
vi.mock('../../src/melee/ui/App.jsx', () => ({ default: ({ practice, fighter }) => <button onClick={() => {
  const plans = [
    { covers: [{ source: 'lesson-1', zone: 1 }] },
    { covers: [{ source: 'lesson-precise', zone: 4 }], move: true },
    { covers: [{ source: 'lesson-precise', zone: 2 }, { source: 'lesson-2', zone: 5 }], move: true },
    { covers: [{ source: 'lesson-precise', zone: 7 }], finisher: true },
  ];
  const result = commitTurn(createGatePractice(practice.index, fighter, practice.checkpoint), { ...emptyPlan(), ...plans[practice.index] });
  if (!reviewGatePractice(practice.index, result).passed) throw new Error('authentic practice failed');
  practice.onAdvance(result.state);
}}>공방 실행</button> }));

afterEach(() => { cleanup(); localStorage.clear(); });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
function opening(response = '물병을 문틈으로 밀어 준다') {
  click('숨을 들이쉰다'); click(/장검을 쥔다/); click(/벽의 흰 선을 따라간다/);
  click('기침한 사람에게 다가간다'); click(new RegExp(response)); click('문을 묶은 것을 살핀다');
  click('문에서 물러나, 사수를 본다');
}
function finish() {
  for (const label of ['무기를 들어 올린다', '받아내고, 다가간다', '두 화살을 넘어간다', '마지막 화살을 받아낸다']) {
    click(label); click('공방 실행');
  }
}

it('plays awakening, discoveries, the water choice and all four real resolved exchanges before recording completion', () => {
  const onMap = vi.fn(); render(<GateTutorial fighter="hero" onMap={onMap} />);
  opening();
  expect(readGatePrologue()).toBeNull();
  finish();
  expect(screen.getByText(/빈 물병을 쥔 손/)).toBeTruthy();
  expect(onMap).not.toHaveBeenCalled();
  click('연에게 손을 내민다'); click('잿빛 국경으로');
  expect(readGatePrologue()).toBe('completed');
  expect(onMap).toHaveBeenCalledTimes(1);
});
it('replays the knock branch without changing existing completion or route data', () => {
  localStorage.setItem('melee:gate-prologue:v1', 'completed');
  localStorage.setItem('melee:expedition:v1', '{"kept":true}');
  const onMap = vi.fn(); render(<GateTutorial fighter="hero" replay onMap={onMap} />);
  opening('같은 박자로 두드린다'); finish();
  expect(screen.getByText(/같은 박자로 답하자/)).toBeTruthy();
  click('연에게 손을 내민다'); click('잿빛 국경으로');
  expect(localStorage.getItem('melee:expedition:v1')).toBe('{"kept":true}');
  expect(readGatePrologue()).toBe('completed');
});
it('allows leaving the first moment without claiming completion', () => {
  const onMap = vi.fn(); render(<GateTutorial fighter="hero" onMap={onMap} />);
  click('지도 바로 가기');
  expect(onMap).toHaveBeenCalledTimes(1); expect(readGatePrologue()).toBe('skipped');
});
