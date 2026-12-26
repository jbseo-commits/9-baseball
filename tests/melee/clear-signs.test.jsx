// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { egoDecide, egoRefusal, syncDelta } from '../../src/melee/engine/ego.js';
import { RESERVES } from '../../src/melee/engine/focus.js';
import { blockReason, dealForecast, dealText } from '../../src/melee/ui/deal-forecast.js';
import { orderAdvice, refusalRule, syncReason } from '../../src/melee/ui/ego-mode.js';
import EgoOrders, { orderSignal } from '../../src/melee/ui/EgoOrders.jsx';

afterEach(cleanup);
const deck = ['precise', 'wide', 'cut', 'assist', 'quickCut', 'heroLunge', 'edgeBurst', 'heavy', 'stance', 'precise'];

it('forecasts the damage the resolver really deals, without reading its dice', () => {
  let inside = 0, turns = 0;
  for (let seed = 1; seed <= 60; seed++) {
    let battle = createBattle(seed, { fighter: 'hero', startDistance: ['far', 'mid', 'close'][seed % 3], expeditionDeck: deck });
    for (let t = 0; t < 4 && battle.phase === 'plan'; t++) {
      const plan = STRATEGIES.greedy(battle), analysis = analysePlan(battle, plan);
      const deal = dealForecast(battle, plan, analysis);
      expect(dealForecast({ ...battle, rng: battle.rng + 999 }, plan, analysis)).toEqual(deal);
      const { state } = commitTurn(battle, plan);
      const dealt = battle.enemy.hp - state.enemy.hp;
      inside += dealt >= deal.min && dealt <= deal.max;
      if (deal.min === deal.max) expect(dealt).toBe(deal.max);
      turns++;
      battle = state;
    }
  }
  expect(inside / turns).toBeGreaterThan(.97);
});

it('is quick enough for every card tap and never breaks the fight', () => {
  const battle = createBattle(7, { fighter: 'hero', startDistance: 'close', expeditionDeck: deck });
  const plan = STRATEGIES.greedy(battle), analysis = analysePlan(battle, plan);
  const from = performance.now();
  for (let i = 0; i < 20; i++) dealForecast(battle, plan, analysis);
  expect((performance.now() - from) / 20).toBeLessThan(40);
  expect(dealForecast({ ...battle, intent: null }, plan, analysis)).toBeNull();
  expect([dealText({ min: 0, max: 22 }), dealText({ min: 12, max: 12, kill: 'sure' }), dealText({ min: 0, max: 30, kill: 'maybe' })])
    .toEqual(['줄 피해 0~22', '줄 피해 12 · 처치', '줄 피해 0~30 · 처치 가능']);
});

it('says why the turn cannot be committed', () => {
  const battle = createBattle(3, { fighter: 'hero', expeditionDeck: ['wide', 'cut', 'cut'], run: { techniqueIndex: null } });
  const covers = battle.hand.slice(0, 2).map((source, i) => ({ source, zone: i * 3 }));
  const analysis = analysePlan(battle, { ...emptyPlan(), covers });
  expect(analysis.valid).toBe(false);
  expect(blockReason(battle, analysis, RESERVES.hero)).toBe(`기력 ${analysis.cost - battle.energy} 부족`);
  const focus = analysePlan({ ...battle, pilot: { ...battle.pilot, charge: 2 } }, { ...emptyPlan(), focus: true });
  expect(focus.errors[0]).toBe('검기는 정밀 받기가 아닌 방어 카드와 함께 써야 합니다.');
  expect(blockReason(battle, focus, RESERVES.hero)).toBe('방어 카드 필요');
});

it('explains a refusal with the exact threshold the engine uses', () => {
  const base = createBattle(5, { fighter: 'hero', startDistance: 'mid' });
  const at = (hp, sync) => egoRefusal({ ...base, player: { ...base.player, hp } }, 'hero', 'hold', sync);
  for (const sync of [0, .4]) {
    const limit = Number(refusalRule('scorn', sync).match(/\d+/)[0]);
    expect(at(limit, sync)).toBeNull();
    expect(at(limit + 1, sync)).toMatchObject({ reason: 'scorn' });
  }
  const refused = { refused: { reason: 'scorn', tendency: 'bravado' }, held: [], active: ['bravado'], right: 'hold', order: 'hold' };
  expect(orderSignal(refused, 'hold', 0).sub).toBe('체력 90% 이하면 듣는다');
});

it('names the cause of every change in trust the engine can make', () => {
  const seen = new Map();
  for (const fighter of ['hero', 'liv']) for (const order of ['free', 'hold', 'press']) for (let seed = 1; seed <= 25; seed++) {
    let s = createBattle(seed, { fighter, startDistance: 'mid' });
    while (s.phase === 'plan' && s.turn < 8) {
      const decision = egoDecide(s, { fighter, order }), next = commitTurn(s, decision.plan).state;
      const delta = syncDelta(s, next, decision), why = syncReason(decision, s, next);
      expect(why).toBeTruthy(); // 움직이지 않은 턴도 까닭을 말한다
      expect(seen.get(why) ?? delta).toBe(delta); seen.set(why, delta);
      s = next;
    }
  }
  expect(seen.size).toBeGreaterThanOrEqual(6);
});

it('tells a beaten player which volley was misread most, and which order answers it for this fighter', () => {
  const missed = Array.from({ length: 6 }, () => ({ kind: 'safe', right: 'press', order: 'free', refusal: null }));
  expect(orderAdvice(missed, 'liv')).toMatchObject({ habit: '다 막을 수 있다', turns: 6, order: '괜찮아, 쳐', rule: null });
  expect(orderAdvice([{ kind: 'heavy', right: 'hold', order: 'press', refusal: { reason: 'scorn' } }], 'hero')).toMatchObject({ order: '몸부터 지켜', rule: '체력 90% 이하면 듣는다' });
  expect(orderAdvice([{ kind: 'heavy', right: 'hold', order: 'hold', refusal: null }], 'hero')).toBeNull();
  expect(orderAdvice([], 'hero')).toBeNull();
});

it('shows the last change of sync with its reason and a visible way to the rules', () => {
  const opened = [];
  render(<EgoOrders onRules={() => opened.push(1)} fighter="liv" enemy="x" previous={{ turn: 2, change: 15, why: '때를 맞춘 말', echo: null }}
    order="press" orders={['free', 'hold', 'press']} stir={[]} note={null} sync={.2} swing="up" onOrder={() => {}} />);
  expect(screen.getByRole('meter').textContent).toContain('+15% 때를 맞춘 말');
  screen.getByRole('button', { name: '지시 설명' }).click();
  expect(opened).toEqual([1]);
});

it('keeps the lesson count on screen while the practice rounds last', () => {
  render(<EgoOrders round={2} fight={1} fighter="hero" enemy="x" previous={{ turn: 1, change: 5, why: '거절했지만 안 다침', echo: null }}
    order="guard" orders={['free', 'guard']} stir={[]} note={null} sync={.05} onOrder={() => {}} />);
  expect(screen.getByRole('meter').textContent).toContain('1번째 싸움 2/2');
});
