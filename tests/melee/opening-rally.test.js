import { describe, expect, it } from 'vitest';
import { CARD_DEFS, RALLY, analysePlan, commitTurn, createBattle, emptyPlan, finisherOption, landedDamage, parryDamage } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { coverCells, ZONE_IDS } from '../../src/melee/engine/zones.js';

const counter = (s) => parryDamage(s, { counterBonus: 0, preciseBonus: 0 });

describe('맞붙은 첫 전투', () => {
  it('starts face to face with four light, visible blows for its first turns', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = createBattle(seed, { rally: true });
      expect(s.distance).toBe('close');
      expect(s.enemy.hp).toBe(RALLY.enemyHp);
      expect(s.intent.shots).toHaveLength(4);
      expect(landedDamage(s, false)).toBe(RALLY.damage);
      expect(counter(s)).toBe(RALLY.counter);
      const { state, events } = commitTurn(s, STRATEGIES.greedy(s));
      expect(events.filter((e) => e.type === 'shot')).toHaveLength(4);
      expect(state.turn).toBe(2);
      expect(state.distance).toBe('close');
      expect(state.intent.shots).toHaveLength(4);
    }
  });

  it('keeps every volley inside one starter guard', () => {
    for (const { zones } of RALLY.patterns.flat()) {
      const fits = ['wide', 'cut'].some((kind) => ZONE_IDS.some((zone) => {
        const cells = coverCells(CARD_DEFS[kind], zone);
        return zones.every((z) => cells.includes(z));
      }));
      expect(fits, zones.join()).toBe(true);
    }
  });

  it('opens 일섬 on the second turn', () => {
    const s = createBattle(7, { rally: true });
    expect(finisherOption(s).allowed).toBe(false);
    expect(analysePlan(s, { ...emptyPlan(), finisher: true }).errors).toContain(finisherOption(s).reason);
    expect(finisherOption(commitTurn(s, STRATEGIES.greedy(s)).state).allowed).toBe(true);
  });

  it('returns to the usual rules after the rally', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let s = createBattle(seed, { rally: true });
      s = commitTurn(commitTurn(s, STRATEGIES.turtle(s)).state, emptyPlan()).state;
      expect(s.turn).toBe(3);
      expect(s.intent.rally).toBeUndefined();
      expect(s.intent.retreat).toBe(true);
      expect(landedDamage(s, false)).toBe(15);
    }
  });

  it('leaves every other battle as it was', () => {
    const s = createBattle(7);
    expect(s).toMatchObject({ distance: 'far', enemy: { hp: 72 } });
    expect(s).not.toHaveProperty('rally');
    expect(finisherOption(createBattle(7, { startDistance: 'close' })).allowed).toBe(true);
  });
});
