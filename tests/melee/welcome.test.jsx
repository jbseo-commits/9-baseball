// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Welcome from '../../src/melee/ui/Welcome.jsx';
import { storagePrefix } from '../../src/melee/storage-scope.js';
import { Title } from '../../src/melee/ui/Premiere.jsx';
import { firstVisit, markIntroSeen } from '../../src/melee/campaign/world-lore.js';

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

it('한 번 시작하면 처음 온 사람이 아니다', () => {
  expect(firstVisit()).toBe(true);
  localStorage.setItem(storagePrefix + 'melee:hearth:v1:liv', '{}'); // 링크로 들어와 놀아 본 사람
  expect(firstVisit()).toBe(false);
  localStorage.clear();
  markIntroSeen(false);
  expect(firstVisit()).toBe(false);
});
