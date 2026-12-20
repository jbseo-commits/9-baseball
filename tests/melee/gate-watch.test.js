import { describe, expect, it } from 'vitest';
import { createGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { analysePlan, emptyPlan } from '../../src/melee/engine/index.js';
import { bodyMarks, previewFlights } from '../../src/melee/stage/body-marks.js';
import { gateForecast } from '../../src/melee/ui/gate-forecast.js';

function inspect(fighter, index, placements = []) {
  const state = createGatePractice(index, fighter);
  const plan = emptyPlan();
  plan.covers = placements.map(([card, zone]) => ({ source: state.hand[card], zone }));
  const analysis = analysePlan(state, plan);
  return { state, analysis, read: gateForecast(state, analysis) };
}

describe('public aim in gate exercises', () => {
  it('shows three possibilities for one opening shot without singling out the head', () => {
    const { state, analysis, read } = inspect('hero', 0);
    expect(read.line).toBe('1발 · 위쪽 세 칸 중 한 곳');
    expect(read.cells.flatMap((cell, i) => cell.threatened ? i : [])).toEqual([0, 1, 2]);
    expect(previewFlights(state.intent, analysis)).toEqual([]);
    expect(bodyMarks(state, analysis).flatMap(m => m.shots)).toEqual([]);
    expect(bodyMarks(state, analysis).filter(m => m.candidate).map(m => m.zone)).toEqual([0, 1, 2]);
    expect(inspect('hero', 0, [[0, 1]]).read.result).toBe('모두 막음');
    const ordinary = { ...state.intent, patternId: 'range' };
    expect(previewFlights(ordinary, analysis)[0].zone).toBe(1);
    expect(bodyMarks({ ...state, intent: ordinary }, analysis)[1].shots).toEqual([1]);
  });

  it('keeps the order of all three arrows separate from total remaining damage', () => {
    const { state, analysis, read } = inspect('liv', 0);
    expect(read.line).toBe('3발 · 머리 → 오른팔 → 복부');
    expect(read.result).toBe('전체 예상 피해 18');
    expect(bodyMarks(state, analysis).map(m => m.shots).flat()).toEqual([1, 2, 3]);
    expect(inspect('liv', 0, [[0, 4]]).read.result).toBe('모두 막음');
  });

  it.each([['hero', 2, 5, '오른어깨', '오른팔'], ['liv', 7, 8, '복부', '오른다리']])(
    'distinguishes a softened piercing arrow from a parry for %s', (who, red, next, first, second) => {
      const softened = inspect(who, 2, [[1, red]]).read;
      expect(softened.line).toBe('2발 · ' + first + ' 관통 → ' + second);
      expect(softened.cells[red]).toMatchObject({ mitigated: true, answered: false });
      expect(softened.result).toMatch(/관통 완화.+피해/);
      const complete = inspect(who, 2, [[0, red], [1, next]]).read;
      expect(complete.cells[red].answered).toBe(true);
      expect(complete.result).toBe('모두 막음');
    });
});
