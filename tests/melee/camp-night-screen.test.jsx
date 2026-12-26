// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CampNight from '../../src/melee/ui/CampNight.jsx';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const tap = name => fireEvent.click(screen.getByRole('button', { name }));

/** 과녁은 말로만 듣고 끝까지 간다 */
function sleepThrough(props) {
  const onDone = vi.fn();
  render(<CampNight fighter="hero" seed={5} memory={{ kept: [] }} ego={false} onDone={onDone} onSkip={() => {}} {...props} />);
  for (let i = 0; i < 9 && !screen.queryByRole('button', { name: '눈을 뜨길 기다린다' }); i++) tap('다음 동작을 본다');
  tap('눈을 뜨길 기다린다');
  tap(/이 싸움을 고른다/);
  tap('말로만 듣는다');
  tap('말로만 듣는다');
  tap(/, 배운다/);
  tap('약속은 다음에 한다');
  tap('눈을 붙인다');
  tap(props.replay ? '돌아간다' : '큰 문으로 간다');
  return onDone.mock.calls[0][0];
}

it('싸움을 건너뛰어도 원정 한 벌이 갖춰진다', () => {
  const before = JSON.stringify(localStorage), run = sleepThrough({});
  expect(run).toMatchObject({ seed: 5, night: 'rest', gatePromise: { id: 'pass' }, index: 0 });
  expect(run.deck).toHaveLength(10);
  expect(JSON.stringify(localStorage)).toBe(before); // 넘기기 전에는 아무것도 저장하지 않는다
});
it('지거나 완주한 뒤의 밤은 같은 원정을 되풀이하지 않는다', () => {
  expect(sleepThrough({ reroll: () => 777 }).seed).toBe(777);
});
