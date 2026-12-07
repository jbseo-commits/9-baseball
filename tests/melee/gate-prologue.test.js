import { describe, expect, it } from 'vitest';
import { createGatePractice, readGatePrologue, reviewGatePractice, saveGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { ARCHER, analysePlan, commitTurn, createBattle, emptyPlan, FIGHTERS } from '../../src/melee/engine/index.js';

import { PRECISE_SOURCE } from './fixtures.js';

const precise = (zone) => ({ source: PRECISE_SOURCE, zone });
const intendedPlans = [
  { covers: [{ source: 'lesson-1', zone: 1 }] },
  { covers: [precise(4)], move: true },
  { covers: [precise(2), { source: 'lesson-2', zone: 5 }], move: true },
  { covers: [precise(7)], finisher: true },
];

describe('gate prologue', () => {
  it.each(FIGHTERS)('takes $id through all four lessons with intact fighter and authentic outcomes', ({ id }) => {
    let checkpoint = null;
    const expectedDistances = ['far', 'mid', 'close', 'close'];
    for (const [index, plan] of intendedPlans.entries()) {
      const battle = createGatePractice(index, id, checkpoint);
      const resolved = commitTurn(battle, { ...emptyPlan(), ...plan });
      const result = reviewGatePractice(index, resolved);
      expect(result.passed).toBe(true);
      expect(result.state.distance).toBe(expectedDistances[index]);
      expect(result.state.player).toMatchObject({ hp: 100, fighter: id });
      if (checkpoint) expect(battle.enemy.hp).toBe(checkpoint.enemy.hp);
      checkpoint = result.state;
    }
    expect(checkpoint).toMatchObject({ phase: 'won', enemy: { hp: 0 } });
  });

  it('only gives CONNECT to the affected normal shot while the precise red parry stays certain', () => {
    const battle = createGatePractice(2, 'hero');
    const analysis = analysePlan(battle, { ...emptyPlan(), ...intendedPlans[2] });
    expect(analysis).toMatchObject({ valid: true, cost: 3, connect: 1 });
    expect(analysis.shots[0]).toMatchObject({ red: true, parry: 1 });
    expect(analysis.shots[1].parry).toBeGreaterThan(0.35);
  });

  it('shows real damage after a missed answer and restores the practice checkpoint on retry', () => {
    const checkpoint = { distance: 'mid', player: { hp: 100 }, enemy: { hp: 56 } };
    const battle = createGatePractice(2, 'sera', checkpoint);
    const mistake = commitTurn(battle, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 2 }] });
    const report = reviewGatePractice(2, mistake);
    expect(report).toMatchObject({ passed: false, state: { distance: 'mid' } });
    expect(report.shots[0]).toMatchObject({ kind: 'hit', playerDamage: 7, pierceGuard: true });
    expect(createGatePractice(2, 'sera', checkpoint)).toEqual(battle);
    expect(checkpoint).toMatchObject({ distance: 'mid', player: { hp: 100 }, enemy: { hp: 56 } });
  });

  it('leaves the actual duel, persona deck, and campaign save independent of practice', () => {
    const initial = createBattle(11, { fighter: 'ines' });
    createGatePractice(1, 'ines');
    expect(createBattle(11, { fighter: 'ines' })).toEqual(initial);
    expect(initial.enemy.hp).toBe(ARCHER.hp);

    const save = new Map([['melee:expedition:v1', '{"BELL":["BELL-N01"]}']]);
    const storage = { getItem: (key) => save.get(key), setItem: (key, value) => save.set(key, value) };
    expect(readGatePrologue(storage)).toBeNull();
    saveGatePrologue('skipped', storage);
    expect(readGatePrologue(storage)).toBe('skipped');
    saveGatePrologue('completed', storage);
    saveGatePrologue('skipped', storage);
    expect(readGatePrologue(storage)).toBe('completed');
    expect(save.get('melee:expedition:v1')).toBe('{"BELL":["BELL-N01"]}');
  });
});
