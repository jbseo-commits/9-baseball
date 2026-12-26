import { describe, expect, it } from 'vitest';
import { createGatePractice, gatePracticeTasks, readGatePrologue, reviewGatePractice, saveGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { ARCHER, analysePlan, commitTurn, createBattle, emptyPlan, FIGHTERS } from '../../src/melee/engine/index.js';

import { compileTurn } from '../../src/melee/stage/timeline.js';
import { PRECISE_SOURCE } from './fixtures.js';

const precise = (zone) => ({ source: PRECISE_SOURCE, zone });
const first = (zone) => ({ source: 'lesson-1', zone });
const second = (zone) => ({ source: 'lesson-2', zone });
const intendedPlans = {
  hero: [
    { covers: [first(1)] },
    { covers: [precise(4)], move: true },
    { covers: [precise(2), second(5)], move: true },
    { covers: [precise(4), second(7)], followup: 'lesson-3' },
    { covers: [precise(7)], finisher: true },
  ],
  karna: [
    { covers: [first(7)] },
    { covers: [precise(6)], move: true },
    { covers: [precise(1)], mods: ['lesson-2'], move: true },
    { covers: [precise(4)], mods: ['lesson-2'], followup: 'lesson-3' },
  ],
  sera: [
    { covers: [first(0)], followup: 'lesson-2' },
    { covers: [first(3)], followup: 'lesson-2' },
    { covers: [precise(0), second(3)], move: true },
    { covers: [first(5)], followup: 'lesson-2' },
  ],
  ines: [
    { covers: [first(3), second(4)] },
    { followup: 'lesson-1' },
    { covers: [precise(2), second(5)], move: true },
    { covers: [precise(4), second(5)], followup: 'lesson-3' },
  ],
  liv: [
    { covers: [first(4)] },
    { covers: [precise(7)], move: true },
    { covers: [precise(7), second(8)], move: true },
    { covers: [second(4), precise(4)], followup: 'lesson-3' },
    { covers: [precise(7)], finisher: true },
  ],
};
const finishers = { karna: 'emberHew', sera: 'shieldHold', ines: 'crossRiposte', liv: 'hookReap', hero: 'ironPoint' };

describe('gate prologue', () => {
  it.each(FIGHTERS)('takes $id through their lessons with authentic outcomes', ({ id }) => {
    let checkpoint = null;
    const expectedDistances = ['far', 'mid', 'close', 'close', 'close'];
    for (const [index, plan] of intendedPlans[id].entries()) {
      const battle = createGatePractice(index, id, checkpoint);
      const resolved = commitTurn(battle, { ...emptyPlan(), ...plan });
      const result = reviewGatePractice(index, resolved);
      const script = compileTurn(resolved.events, { doctrineArt: true, defenseFlow: false });
      expect(Number.isFinite(script.duration)).toBe(true);
      expect(script.cues.every(({ t }) => Number.isFinite(t))).toBe(true);
      expect(resolved.analysis.errors).toEqual([]);
      expect(result.passed, `lesson ${index + 1}`).toBe(true);
      expect(result.state.distance).toBe(expectedDistances[index]);
      expect(result.state.player).toMatchObject({ hp: 100, fighter: id });
      if (checkpoint) expect(battle.enemy.hp).toBe(checkpoint.enemy.hp);
      if (index === 3) expect(resolved.events).toContainEqual(expect.objectContaining({ type: 'followup', kind: finishers[id] }));
      checkpoint = result.state;
    }
    if (['hero', 'liv'].includes(id)) expect(checkpoint).toMatchObject({ phase: 'won', enemy: { hp: 0 } });
  });

  it('accepts the real ground evade and carries its CONNECT opening into the next lesson', () => {
    const battle = createGatePractice(1, 'ines');
    const resolved = commitTurn(battle, { ...emptyPlan(), ...intendedPlans.ines[1] });
    const script = compileTurn(resolved.events, { doctrineArt: true });
    expect(resolved.state.stats.evades).toBe(1);
    expect(script.cues).toContainEqual(expect.objectContaining({ type: 'ground' }));
    expect(createGatePractice(2, 'ines', resolved.state).pilot.opening).toBe('shadowStep');
    const basicEvade = commitTurn(battle, { ...emptyPlan(), evade: true });
    expect(basicEvade.state.distance).toBe('mid');
    expect(reviewGatePractice(1, basicEvade).passed).toBe(false);
  });

  it('accepts a clean sweep even if the guaranteed parry covers the other shot or neither shot', () => {
    for (const centre of [4, 7]) for (const lock of [4, 7, null]) {
      const state = createGatePractice(3, 'liv');
      const covers = [second(centre), ...(lock == null ? [] : [precise(lock)])];
      const result = commitTurn(state, { ...emptyPlan(), covers, followup: 'lesson-3' });
      expect(result.events).toContainEqual(expect.objectContaining({ type: 'followup', kind: 'hookReap' }));
      expect(reviewGatePractice(3, result)).toMatchObject({
        passed: true, receipt: '화살 2발을 막았다 · 가시 휩쓸기', remedy: null,
      });
    }
  });

  it('requires the actual follow-up event even with the right cards reserved', () => {
    const battle = createGatePractice(3, 'liv');
    const resolved = commitTurn(battle, { ...emptyPlan(), ...intendedPlans.liv[3] });
    expect(gatePracticeTasks(3, resolved.analysis, 'liv').every(({ done }) => done)).toBe(true);
    expect(resolved.analysis.cost).toBe(3);
    const withoutFollowup = { ...resolved, events: resolved.events.filter(({ type }) => type !== 'followup') };
    expect(reviewGatePractice(3, withoutFollowup).passed).toBe(false);
  });

  it('only gives CONNECT to the affected normal shot while the precise red parry stays certain', () => {
    const battle = createGatePractice(2, 'hero');
    const analysis = analysePlan(battle, { ...emptyPlan(), ...intendedPlans.hero[2] });
    expect(analysis).toMatchObject({ valid: true, cost: 3, connect: 1 });
    expect(analysis.shots[0]).toMatchObject({ red: true, parry: 1 });
    expect(analysis.shots[1].parry).toBeGreaterThan(0.35);
  });

  it('shows real damage after a missed answer and restores the practice checkpoint on retry', () => {
    const checkpoint = { distance: 'mid', player: { hp: 100 }, enemy: { hp: 56 } };
    const battle = createGatePractice(2, 'sera', checkpoint);
    const mistake = commitTurn(battle, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 0 }] });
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

  it('preserves the legacy completion for the sword fighter and saves each new fighter independently', () => {
    const legacy = 'melee:gate-prologue:v1';
    const save = new Map([[legacy, 'completed']]);
    const storage = { getItem: (key) => save.get(key), setItem: (key, value) => save.set(key, value) };
    expect(readGatePrologue(storage, 'hero')).toBe('completed');
    for (const { id } of FIGHTERS.slice(1)) expect(readGatePrologue(storage, id)).toBeNull();
    saveGatePrologue('skipped', storage, 'karna');
    saveGatePrologue('completed', storage, 'ines');
    saveGatePrologue('skipped', storage, 'ines');
    expect(readGatePrologue(storage, 'karna')).toBe('skipped');
    expect(readGatePrologue(storage, 'ines')).toBe('completed');
    expect(readGatePrologue(storage, 'sera')).toBeNull();
    expect(save.get(legacy)).toBe('completed');
  });
});

describe('checkpoint feedback', () => {
  it('distinguishes one possible shot across three zones from three incoming arrows', () => {
    for (const [fighter, count] of [['hero', '화살을 막았다'], ['liv', '화살 3발을 막았다']]) {
      const result = commitTurn(createGatePractice(0, fighter), { ...emptyPlan(), ...intendedPlans[fighter][0] });
      expect(reviewGatePractice(0, result).receipt).toBe(count);
    }
  });
  it('names a missing reservation even on a perfect parry with no injury', () => {
    const safe = commitTurn(createGatePractice(1, 'hero'), { ...emptyPlan(), covers: [precise(4)] });
    expect(reviewGatePractice(1, safe)).toMatchObject({ passed: false, missing: '돌파 예약', receipt: null });
    const step = commitTurn(createGatePractice(1, 'hero'), { ...emptyPlan(), ...intendedPlans.hero[1] });
    expect(reviewGatePractice(1, step).receipt).toBe('튕겨 내고 한 걸음 다가갔다');
  });
});
