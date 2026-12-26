// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { OverheadIntent } from '../../src/melee/ui/OverheadIntent.jsx';
import { TouchContext } from '../../src/melee/ui/TimingLayer.jsx';
import { dealForecast } from '../../src/melee/ui/deal-forecast.js';
import { worstContact } from '../../src/melee/ui/defeat-recap.js';
import { rebuildTurn } from '../../src/melee/ui/turn-study.js';
import { useLine } from '../../src/melee/ui/use-feedback.js';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('keeps the overhead forecast alive when its anchor arrives a frame later', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const battle = createBattle(5, { fighter: 'hero', startDistance: 'close' }), analysis = analysePlan(battle, STRATEGIES.greedy(battle));
  const view = at => <TouchContext.Provider value><OverheadIntent battle={battle} analysis={analysis} at={at} /></TouchContext.Provider>;
  const ui = render(view(null));
  ui.rerender(view({ x: 700, y: 300 }));
  expect(error.mock.calls.filter(([m]) => /Hooks/.test(m))).toEqual([]);
});

it('says what a hit adds instead of odds when parrying by hand', () => {
  const use = { zones: ['가슴'], chance: .5 };
  expect(useLine(use)).toContain('패링 50%');
  expect(useLine(use, true)).toBe('가슴 방어 · 맞추면 반격 +3');
  expect(useLine({ ...use, chance: .35 }, true)).toBe('가슴 방어');
});

it('forecasts from no hit to every hit, whatever the dice would say', () => {
  for (let seed = 1; seed < 12; seed++) {
    const battle = createBattle(seed, { fighter: 'liv', startDistance: 'close' }), plan = STRATEGIES.greedy(battle);
    const range = dealForecast(battle, plan, analysePlan(battle, plan), true);
    for (const marks of [[], Array(16).fill('hit'), ['hit'], [undefined, 'hit']]) {
      const dealt = battle.enemy.hp - commitTurn(battle, plan, { marks }).state.enemy.hp;
      expect(dealt).toBeGreaterThanOrEqual(range.min);
      expect(dealt).toBeLessThanOrEqual(range.max);
    }
  }
});

it('rebuilds a studied turn from the presses that led to it', () => {
  let state = createBattle(9, { fighter: 'hero', startDistance: 'close' });
  const plans = [];
  let worst, turn;
  while (state.phase === 'plan' && plans.length < 3) {
    const plan = { ...STRATEGIES.greedy(state), covers: plans.length === 2 ? [] : STRATEGIES.greedy(state).covers }, marks = [plans.length % 2 ? 'hit' : undefined, 'hit'];
    const valid = analysePlan(state, plan).valid ? plan : STRATEGIES.greedy(state);
    const outcome = commitTurn(state, valid, { marks });
    plans.push({ plan: valid, marks });
    worst = worstContact(null, state, outcome);
    turn = state;
    if (worst) break;
    state = outcome.state;
  }
  expect(worst).toBeTruthy();
  const receipt = JSON.parse(JSON.stringify({ fighter: 'hero', startDistance: 'close', plans, seed: 9, turn: turn.turn, enemy: null, pattern: turn.intent.patternId, hand: turn.hand.join(), zone: worst.shot.zone, lost: worst.lost }));
  expect(rebuildTurn(receipt, null)?.before.enemy.hp).toBe(turn.enemy.hp);
});
