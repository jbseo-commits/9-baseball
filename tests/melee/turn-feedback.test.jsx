import { describe, expect, it } from 'vitest';
import { editTurn, newTurnHistory } from '../../src/melee/ui/plan-history.js';
import { placeAt } from '../../src/melee/ui/piece-drag.js';
import { winningStrikes } from '../../src/melee/ui/WinningExchange.jsx';

const act = type => state => editTurn(state, { type });
const undo = act('undo'), redo = act('redo');
const put = (state, zone, type = 'preview') => editTurn(state, { type, change: plan => ({
  ...plan, covers: placeAt(plan.covers, 'first', zone),
}) });
const combo = {
  current: { ...newTurnHistory().current, focus: true, mastery: true, followup: 'tech',
    covers: [{ source: 'first', zone: 0 }, { source: 'second', zone: 1 }] },
  past: [], future: [], preview: null,
};

describe('edits within one turn', () => {
  it('coalesces all positions of one drag and recovers the exact order, reserve and technique', () => {
    const state = act('finish')(put(put(put(combo, 4), 7), 8));
    expect(state.current.covers.map(c => c.zone)).toEqual([8, 1]);
    expect(state.past).toHaveLength(1);
    expect(undo(state).current).toBe(combo.current);
    expect(redo(undo(state))).toEqual(state);
    expect(act('reset')(undo(state))).toEqual(newTurnHistory());
  });

  it('preserves redo on cancel and same-cell drops, but clears it on a new edit', () => {
    const state = undo(put(combo, 8, 'edit'));
    expect(act('finish')(put(put(state, 4), 0))).toEqual(state);
    expect(act('cancel')(put(state, 7))).toEqual(state);
    const edited = put(state, 3, 'edit');
    expect(redo(edited)).toBe(edited);
    expect(undo(edited).current).toBe(combo.current);
  });
});

describe('winning exchange', () => {
  const counter = (from, to) => ({ type: 'shot', kind: 'parry', enemyHpBefore: from, enemyHp: to, enemyDamage: 40 });
  it('shows actual lost HP even on overkill and ignores reservations that never fired', () => {
    expect(winningStrikes([{ type: 'volley', mastery: { name: '예약' } },
      { type: 'shot', kind: 'guard' }, { ...counter(2, 0), finisher: true }]))
      .toEqual([{ name: '일섬', damage: 2 }]);
  });
  it('counts only the close dodge that actually struck back', () => {
    expect(winningStrikes([{ ...counter(8, 8), kind: 'evade' }, { ...counter(8, 0), kind: 'evade' }]))
      .toEqual([{ name: '회피 반격', damage: 8 }]);
  });
  it('keeps the final technique visible after nine counters without counting excess damage', () => {
    const events = Array.from({ length: 9 }, (_, i) => counter(10 - i, 9 - i));
    events.push({ type: 'followup', name: '기술', mastery: { name: '가시밭 쓸기' }, enemyDamage: 1 });
    expect(winningStrikes(events)).toEqual([{ name: '연속 반격 ×9', damage: 9 }, { name: '가시밭 쓸기', damage: 1 }]);
  });
});
