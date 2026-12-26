// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { saveDeckMeta, readDeckMeta } from '../../src/melee/campaign/deck-run.js';
import { fallLines } from '../../src/melee/campaign/journey.js';
import { ReturnBook } from '../../src/melee/ui/ReturnBook.jsx';

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

it.each(['hero','liv'])('the last real instruction changes the voice under the gate for %s', fighter => {
  const wake = signal => {
    const page = fallLines(1,'이음돌 둑길',{ fighter,signal });
    return page.lines[1]+page.wake.line;
  };
  const free = wake({ order:'free' });
  const refused = wake({ order:'hold',refused:true });
  const held = wake({ order:'hold',checked:true });
  const silent = wake(null);
  const united = wake({ order:'free',united:true });
  expect(new Set([silent,free,refused,held,united]).size).toBe(5);
  expect(silent).not.toMatch(/몸부터 지켜|괜찮아, 쳐|맡기|목소리|굳혀/);
  expect(free).toMatch(/말|소리/);
  expect(refused).toMatch(/들었|들렸/);
  expect(held).toContain('몸부터 지켜');
  if (fighter === 'liv') expect(wake({order:'press'})).toContain('괜찮아, 쳐');
  else expect(wake({order:'guard'})).toContain('몸부터 지켜'); // 예전 기록의 ‘굳혀’는 ‘몸부터 지켜’로 읽는다
  for (const s of [silent,free,refused,held,united]) {
    expect(s).toContain('관문 아래');
    expect(s).not.toMatch(/첫 종의 대답|전생|창조|플레이어|동기화/);
  }
});

const memory = { returns:2, kept:[], last:null };
const tap = label => fireEvent.click(screen.getByRole('button',{name:label}));
it.each(['hero','liv'])('the return book plays only the endings %s has actually earned', fighter=>{
  const other = fighter==='hero'?'liv':'hero';
  saveDeckMeta({fighter:other,acts:3,clears:4});
  const props = { fighter, memory, companion:memory, muted:true };
  const never = render(<ReturnBook {...props} />);
  tap('귀환록');
  expect(screen.queryByText('첫 번째 종소리')).toBeNull();
  expect(screen.queryByText('대답')).toBeNull();
  never.unmount();
  saveDeckMeta({fighter,acts:3,clears:1});
  const { unmount } = render(<ReturnBook {...props} />);
  tap('귀환록');
  const door = screen.getByRole('button',{name:/첫 번째 종소리/});
  expect(screen.queryByText(/두 번째 종소리/)).toBeNull();
  fireEvent.click(door);
  expect(screen.getByRole('region',{name:'첫 번째 종소리'})).toBeTruthy();
  tap('다음 장면');
  expect(screen.getByText(/마르지 않은/)).toBeTruthy();
  tap('목차');
  expect(document.activeElement).toBe(screen.getByRole('button',{name:/첫 번째 종소리/}));
  expect(readDeckMeta(fighter).clears).toBe(1);
  unmount();

  saveDeckMeta({fighter,acts:3,clears:7});
  render(<ReturnBook {...props} />);
  tap('귀환록');
  const archive=screen.getByRole('region',{name:'바다 성에서'});
  expect(within(archive).getAllByRole('button')).toHaveLength(4);
  fireEvent.click(within(archive).getByRole('button',{name:/대답/}));
  tap('다음 장면');
  expect(screen.getByText(fighter==='liv'?/갈고리 자루로/:/칼자루로/)).toBeTruthy();
  tap('다음 장면');
  if (fighter === 'hero') {
    expect(screen.getByText('해 질 녘의 관문.')).toBeTruthy();
    expect(document.querySelector('.key-dusk').dataset.fighter).toBe('hero');
    tap('다음 장면');
  }
  expect(screen.getByText(fighter==='liv'?/나루의 영혼이 풀려난다.*손을 내민다/:/칼을 집어넣고/)).toBeTruthy();
  const read = () => document.querySelector('.journey-cut canvas[data-touch]')?.dataset.touch;
  expect(read()).toBe(fighter === 'liv' ? 'landing' : 'hand');
  expect(screen.getByText(fighter==='liv'?/네가 살아도 되는 거야/:/손 떨리는 거/)).toBeTruthy();
  tap('다음 장면');
  expect(read()).toBe('bread');
  expect(screen.getByText(/빵/)).toBeTruthy();
  expect(screen.getByText(/엄마, 아직 따뜻해요/)).toBeTruthy();
  tap('다음 장면');
  expect(screen.getByText(/스무 걸음의 법은 끝났다/)).toBeTruthy();
  if (fighter === 'liv') {
    expect(screen.getByText(/들리죠/)).toBeTruthy();
    tap('다음 장면');
    expect(screen.getByText(/뒤를 돌아보지 않는다/)).toBeTruthy();
    expect(document.querySelector('.key-dusk').dataset.fighter).toBe('liv');
    tap('다음 장면');
    expect(screen.getByText(/까닭 모를 눈물/)).toBeTruthy();
    expect(document.querySelector('.cut-last-boat .order-recall')).toBeTruthy();
    expect(screen.getByText(/누구의 것이었을까/)).toBeTruthy();
  }
  tap('귀환록 닫기');
  expect(readDeckMeta(fighter).clears).toBe(7);
});

it('does not give a legacy fighter the swordswoman’s book when only a clear survives',()=>{
  saveDeckMeta({fighter:'sera',acts:3,clears:1});
  const {container}=render(<ReturnBook fighter="sera" memory={false} companion={false} muted />);
  expect(container.querySelector('button')).toBeNull();
  expect(readDeckMeta('sera').clears).toBe(1);
});
