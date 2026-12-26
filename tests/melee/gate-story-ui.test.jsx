// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
// Transform the actual sprite manifests before timing the mocked stage's readiness.
import '../../src/melee/art/fighters.js';
import GateTutorial from '../../src/melee/ui/GateTutorial.jsx';
import { gateResponse, readGatePrologue, createGatePractice, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { commitTurn, emptyPlan } from '../../src/melee/engine/index.js';

const directed = vi.hoisted(() => []);
const constructed = vi.hoisted(() => ({ count: 0 }));
vi.mock('../../src/melee/stage/prologue/gate-stage.js', () => ({ GateStage: class {
  constructor() { constructed.count++; }
  async init() {} async direct(shot, response) { directed.push([shot, response]); return true; }
  enterBattle() {} destroy() {} skipStory() {}
} }));
vi.mock('../../src/melee/audio.js', () => ({ createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }) }));
vi.mock('../../src/melee/ui/App.jsx', () => ({ default: ({ practice, fighter }) => <button onClick={() => {
  const plans = [
    { covers: [{ source: 'lesson-1', zone: 1 }] },
    { covers: [{ source: 'lesson-precise', zone: 4 }], move: true },
    { covers: [{ source: 'lesson-precise', zone: 2 }, { source: 'lesson-2', zone: 5 }], move: true },
    { covers: [{ source: 'lesson-precise', zone: 4 }, { source: 'lesson-2', zone: 7 }], followup: 'lesson-3' },
    { covers: [{ source: 'lesson-precise', zone: 7 }], finisher: true },
  ];
  const result = commitTurn(createGatePractice(practice.index, fighter, practice.checkpoint), { ...emptyPlan(), ...plans[practice.index] });
  if (!reviewGatePractice(practice.index, result).passed) throw new Error('authentic practice failed');
  if (!practice.stage || !practice.sound) throw new Error('battle must borrow the continuous stage');
  practice.onAdvance(result.state, reviewGatePractice(practice.index, result).receipt);
}}>공방 실행</button> }));

afterEach(() => { cleanup(); localStorage.clear(); directed.length = 0; constructed.count = 0; });
const click = async (name) => {
  for (let i = 0; i < 5 && document.querySelector('.gate-next-line'); i++) {
    const more = document.querySelector('.gate-next-line');
    await waitFor(() => expect(more.disabled).toBe(false));
    fireEvent.click(more);
  }
  const button = await screen.findByRole('button', { name, exact: true });
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
};
async function opening(response = '물병을 문틈으로 넣어 준다') {
  await click('숨을 들이쉰다'); await click('장검을 쥔다'); await click('흰 선을 살핀다');
  await click('기침한 사람에게 다가간다'); await click(response); await click('줄을 따라 위를 올려다본다');
  await click('활 든 사람에게 다가간다');
}
async function finish() {
  for (const label of ['화살을 막을 준비를 한다', '틈을 노려 다가간다', '화살을 막고 더 다가간다']) {
    await click(label); await click('공방 실행');
  }
  await click('연이 줄을 잡을 때까지 버틴다'); await click('공방 실행');
  expect(screen.queryByRole('button', { name: '공방 실행' })).toBeNull();
  await click('마지막 화살을 막는다'); await click('공방 실행');
}
it('keeps one world through awakening, water cooperation and five authentic exchanges before completion', async () => {
  const onMap = vi.fn(); render(<GateTutorial fighter="hero" onMap={onMap} />);
  await opening(); expect(readGatePrologue()).toBeNull(); await finish();
  expect(await screen.findByText(/빈 물병, 돌려줄게/)).toBeTruthy();
  expect(screen.getByRole('status').textContent).toContain('튕겨 내고 줄을 끊었다');
  expect(onMap).not.toHaveBeenCalled();
  await click('연이 펼친 지도를 본다'); await click('지도를 받는다');
  expect(readGatePrologue()).toBe('completed'); expect(onMap).toHaveBeenCalledTimes(1); expect(onMap).toHaveBeenCalledWith('completed');
  expect(constructed.count).toBe(1);
  expect(gateResponse('hero')).toBe('water');
  expect(directed.map(([shot]) => shot)).toEqual(expect.arrayContaining(['water', 'signal-water', 'cooperate', 'secured', 'reunion-water', 'map']));
});
it('stages the knock cooperation and ending without overwriting replay saves', async () => {
  localStorage.setItem('melee:gate-prologue:v1', 'completed'); localStorage.setItem('melee:expedition:v1', '{"kept":true}');
  render(<GateTutorial fighter="hero" replay onMap={vi.fn()} />);
  await opening('문을 두드린다'); await finish();
  expect(await screen.findByText(/이제 얼굴 보고 인사하네/)).toBeTruthy();
  await click('연이 펼친 지도를 본다');
  expect(await screen.findByText(/거긴 쌍종이라고/)).toBeTruthy();
  await click('지도를 받는다');
  expect(localStorage.getItem('melee:expedition:v1')).toBe('{"kept":true}');
  expect(readGatePrologue()).toBe('completed');
  expect(directed).toContainEqual(['secured', 'knock']);
  expect(gateResponse('hero')).toBeNull();
  expect(directed).toContainEqual(['reunion-knock', 'knock']);
});
it('allows leaving during loading without claiming completion or reporting it twice', () => {
  const onMap = vi.fn(); render(<GateTutorial fighter="hero" onMap={onMap} />);
  const leave = screen.getByRole('button', { name: '지도', exact: true });
  fireEvent.click(leave); fireEvent.click(leave);
  expect(onMap).toHaveBeenCalledTimes(1); expect(onMap).toHaveBeenCalledWith('skipped'); expect(readGatePrologue()).toBe('skipped');
  expect(gateResponse('hero')).toBeNull();
});
