import { describe, expect, it } from 'vitest';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { bodyMarks, previewFlights } from '../../src/melee/stage/body-marks.js';
import { baseCounter, planVerdict, zoneForecast } from '../../src/melee/ui/zone-forecast.js';
import { intentChips } from '../../src/melee/ui/OverheadIntent.jsx';

function advance(strategy, n) {
  let state = createBattle(1);
  for (let i = 0; i < n; i++) state = commitTurn(state, strategy(state)).state;
  return state;
}

describe('planning shows the same attacks as the resolver', () => {
  it('removes two cancelled attacks from the grid, body, paths, verdict and narration', () => {
    const state = advance(STRATEGIES.greedy, 2);
    const plan = { ...emptyPlan(), covers: [{ source: 'c10', zone: 0 }], finisher: true };
    const a = analysePlan(state, plan);
    const { events } = commitTurn(state, plan);
    expect(events.filter(e => e.type === 'cancel')).toHaveLength(2);
    expect(planVerdict(state, a).hurt).toBe(0);
    expect(zoneForecast(state.intent, a).filter(c => c.threatened)).toHaveLength(1);
    expect(bodyMarks(state, a).flatMap(m => m.shots)).toEqual([1]);
    expect(previewFlights(state.intent, a)).toHaveLength(1);
    expect(intentChips(state, a).flatMap(c => c.orders)).toEqual([1]);
    expect(previewFlights(state.intent, analysePlan(state, { ...plan, finisher: false }))).toHaveLength(3);
  });
  it('quotes the far counter after the archer has taken aim', () => {
    const state = advance(STRATEGIES.turtle, 4);
    const plan = { ...emptyPlan(), covers: [{ source: 'c10', zone: 0 }] };
    expect(baseCounter(state)).toBe(1);
    const shot = commitTurn(state, plan).events.find(e => e.type === 'shot' && e.kind === 'parry');
    expect(shot.enemyDamage).toBe(1);
  });
  it('keeps the entire volley visible for a conditional finisher', () => {
    const state = advance(STRATEGIES.greedy, 2);
    const a = analysePlan(state, { ...emptyPlan(), covers: [{ source: 'c5', zone: 0 }], finisher: true });
    expect(a.valid).toBe(true);
    expect(a.shots[0].parry).toBeCloseTo(.35);
    expect(planVerdict(state, a)).toMatchObject({ hurt: 37, estimate: '최대' });
    expect(previewFlights(state.intent, a)).toHaveLength(3);
  });
  it('reports a guaranteed killing counter before an attempted advance', () => {
    const state = advance(STRATEGIES.greedy, 3);
    const plan = { ...emptyPlan(), covers: [{ source: 'c10', zone: 4 }], move: true };
    expect(analysePlan(state, plan).counterStop).toBe('win');
    expect(commitTurn(state, plan).state.phase).toBe('won');
  });
  it('does not describe a ward-absorbed hit as a perfect block', () => {
    const state = createBattle(1);
    const a = analysePlan(state, emptyPlan());
    state.pilot = { techWard: 100, relics: [] };
    expect(planVerdict(state, a)).toMatchObject({ hurt: 0, text: '피격 · 피해 0' });
  });
});
