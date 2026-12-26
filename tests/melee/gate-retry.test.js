import { describe, expect, it } from 'vitest';
import { createGatePractice, gateLessons, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { gateRetry } from '../../src/melee/ui/gate-retry.js';
import { paintedCard } from '../../src/melee/art/premiere.js';

function feedback(fighter, index, zones, extra = {}) {
  const s = createGatePractice(index, fighter);
  const covers = zones.map((zone, i) => ({ zone, source: s.hand[i] }));
  const report = reviewGatePractice(index, commitTurn(s, { ...emptyPlan(), covers, ...extra }));
  const next = gateRetry(gateLessons(fighter)[index], fighter, report);
  const art = paintedCard(fighter, report.remedy.kind);
  expect(art).toBeTruthy();
  expect(report.passed).toBe(false);
  return { ...next, kind: report.remedy.kind, lost: s.player.hp - report.state.player.hp };
}

describe('one correction for a failed gate exchange', () => {
  it.each([['hero', 4, 2, '오른팔'], ['liv', 7, 7, '오른다리']])(
    'distinguishes a missing step, a second hit and a pierced guard for %s', (fighter, first, red, target) => {
      const stalled = feedback(fighter, 1, [first]);
      expect(stalled).toMatchObject({ kind: 'advance', hit: false, lost: 0, outcome: '피해 없이 방어' });
      expect(stalled.instruction).toContain('돌파');
      const gap = feedback(fighter, 2, [red], { move: true });
      expect(gap).toMatchObject({ kind: fighter === 'liv' ? 'wide' : 'assist', lost: 9, outcome: target + ' 피격 · 피해 9' });
      expect(gap.instruction).toContain(fighter === 'liv' ? '넓은 가드' : '보조 받기');
      const pierced = feedback(fighter, 2, []);
      expect(pierced).toMatchObject({ kind: 'precise', lost: 23 });
      expect(pierced.line).toContain('붉은 화살');
      expect(pierced.instruction).toMatch(/빛나는 카드.*‘결정’.*‘정밀 받기’/);
      expect(pierced.outcome).toContain('총 피해 23');
    });

  it('uses each real opening and last card, including the zero-cost sweep', () => {
    expect(feedback('hero', 0, []).kind).toBe('wide');
    expect(feedback('liv', 0, []).kind).toBe('shaftGuard');
    expect(feedback('hero', 4, [7]).kind).toBe('finisher');
    expect(feedback('liv', 4, [7]).kind).toBe('finisher');
    expect(feedback('hero', 3, [4]).kind).toBe('cut');
    expect(feedback('hero', 3, [4, 7]).kind).toBe('ironPoint');
    expect(feedback('liv', 3, [7, 4]).kind).toBe('hookReap');
  });
});
