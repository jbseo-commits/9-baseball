// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { cardWish, repayWish, settleWish, WISH, WISH_LINES } from '../../src/melee/campaign/card-wish.js';
import { createRun, readDeckRun, rewardOptions, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { deckEntryDef } from '../../src/melee/engine/content.js';
import { CardOffers } from '../../src/melee/ui/Expedition.jsx';

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });
const pending = (fighter, seed, index = 1) => ({ ...createRun(fighter, seed, null, fighter === 'hero' ? 'red-oath' : 'thorn-reap'), pending: true, index });
const stopOf = run => expeditionBattles(run.seed, run)[run.index];

it('검사는 치는 카드에, 리브는 넓게 덮는 카드에 손이 간다. 같은 보상에서는 늘 같은 카드다', () => {
  let strikes = 0, wides = 0, seen = 0;
  for (let seed = 1; seed <= 40; seed++) for (const fighter of ['hero', 'liv']) {
    const run = pending(fighter, seed), stop = stopOf(run), wish = cardWish(run, stop);
    expect(rewardOptions(run, stop).map(o => o.kind)).toContain(wish.kind);
    expect(cardWish(run, stop)).toEqual(wish);
    expect(WISH_LINES[fighter][wish.why]).toBeTruthy();
    const def = deckEntryDef(wish.kind);
    if (fighter === 'liv' && wish.why === 'wide') { expect(['row', 'cross']).toContain(def.shape); wides++; }
    if (fighter === 'hero') { expect(def.shape === 'row' || def.shape === 'cross').toBe(rewardOptions(run, stop).every(o => ['row', 'cross'].includes(deckEntryDef(o.kind).shape))); strikes++; }
    seen++;
  }
  expect(seen).toBe(80); expect(strikes).toBe(40); expect(wides).toBeGreaterThan(20);
  expect(cardWish({ ...pending('hero', 3), relicPending: true }, stopOf(pending('hero', 3)))).toBeNull();
  expect(cardWish({ ...pending('hero', 3), pending: false }, stopOf(pending('hero', 3)))).toBeNull();
});

it('집어 주면 오르고, 다른 걸 고르면 내리고, 믿는 사이면 덜 내린다', () => {
  const wish = { kind: 'heavy', why: 'reach' };
  expect(settleWish({ trust: .3 }, wish, { kind: 'heavy' })).toMatchObject({ trust: .4, wish: undefined, reply: 'granted' });
  expect(settleWish({ trust: .3 }, wish, { kind: 'wide' })).toMatchObject({ trust: .23, wish: 'wide', reply: 'denied' });
  expect(settleWish({ trust: .7 }, wish, { kind: 'wide' })).toMatchObject({ trust: .67, reply: 'yielded' });
  expect(settleWish({ trust: .3 }, wish, null)).toMatchObject({ trust: .23, wish: undefined, reply: 'skipped' });
  expect(settleWish({ trust: .02 }, wish, null).trust).toBeUndefined(); // 0 밑으로는 안 내려간다
  expect(settleWish({ trust: .93 }, wish, { kind: 'heavy' }).trust).toBe(WISH.cap); // 합일은 싸움에서만 온다
  expect(settleWish({ trust: .98 }, wish, { kind: 'heavy' })).toMatchObject({ trust: .98 }); // 상이 벌이 되지 않는다
  expect(settleWish({ trust: .3, wish: 'cut' }, wish, { field: true })).toMatchObject({ trust: .3, wish: 'cut', reply: null });
});

it('내가 고른 카드가 정말 쓰여 이겼을 때만 갚는다', () => {
  const log = plan => [{ plan: { covers: [], mods: [], ...plan } }];
  const run = { wish: 'wide' };
  expect(repayWish(run, .25, log({ covers: ['assist@3'] }))).toBeNull();
  expect(repayWish(run, .25, log({ covers: ['wide@4'] }))).toMatchObject({ trust: .35, kind: 'wide' });
  expect(repayWish({ wish: 'heavy' }, .25, log({ mods: ['heavy'] }))).toBeTruthy();
  expect(repayWish({ wish: 'ironPoint' }, .25, log({ followup: 'ironPoint' }))).toBeTruthy();
  expect(repayWish(run, .98, log({ covers: ['wide@4'] })).change).toBe(0);
  expect(repayWish({}, .25, log({ covers: ['wide@4'] }))).toBeNull();
});

it('고른 카드의 기억은 에고 원정에만, 덱에 있을 때만 저장된다', () => {
  const run = createRun('hero', 7, null, 'red-oath');
  saveDeckRun({ ...run, wish: run.deck[0], trust: .2 }, { fighter: 'hero', ego: true });
  expect(readDeckRun('hero', { ego: true }).wish).toBe(run.deck[0]);
  localStorage.clear();
  saveDeckRun({ ...run, wish: 'nope' }, { fighter: 'hero', ego: true });
  expect(readDeckRun('hero', { ego: true }).wish).toBeUndefined();
});

it('보상 화면에서 전사의 손과 값을 고르기 전에 보여 주고, 덱빌딩 모드에는 없다', () => {
  const run = { ...pending('liv', 4), trust: .3 }, stop = stopOf(run), wish = cardWish(run, stop), onChoose = vi.fn();
  const view = render(<CardOffers run={run} stop={stop} onChoose={onChoose} wish={wish} />);
  const wanted = view.container.querySelector('[data-wished]');
  expect(wanted.querySelector('.wish-hand')).toBeTruthy();
  expect(wanted.getAttribute('aria-label')).toContain('전사가 손을 뻗은 카드');
  expect(view.container.querySelector('.card-wish').textContent).toContain(WISH_LINES.liv[wish.why]);
  fireEvent.click(wanted);
  expect(view.container.querySelector('.wish-price').textContent).toContain('신뢰 +10%');
  fireEvent.click([...view.container.querySelectorAll('.deck-choice-card')].find(b => b !== wanted));
  expect(view.container.querySelector('.wish-price').textContent).toMatch(/신뢰 −7%.*써서 이기면 \+10%/);
  fireEvent.click(screen.getByRole('button', { name: /덱에 추가|강화 적용/ }));
  expect(onChoose.mock.calls[0][0].kind).not.toBe(wish.kind);
  view.rerender(<CardOffers run={run} stop={stop} onChoose={onChoose} />);
  expect(view.container.querySelector('.card-wish, [data-wished], .wish-price')).toBeNull();
});
