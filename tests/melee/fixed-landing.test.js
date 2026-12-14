import { describe, expect, it } from 'vitest';
import { createBattle, commitTurn } from '../../src/melee/engine/battle.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { shotZone } from '../../src/melee/engine/suggest.js';
import { ARCHER, parryDamage } from '../../src/melee/engine/content.js';

// The numbered cell on the hero's body is where that arrow lands: the gate duel draws every landing before planning,
// as the expedition encounters always did.
describe('fixed landing in the gate duel', () => {
  it('lands every arrow on the zone its number showed', () => {
    let checked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let s = createBattle(seed);
      for (let turn = 0; turn < 6 && s.phase === 'plan'; turn++) {
        const shown = s.intent.shots.map((shot) => (shot.ground ? null : shotZone(shot)));
        for (const shot of s.intent.shots) if (!shot.ground) expect(Object.keys(shot.weights)).toHaveLength(1);
        const { state, events } = commitTurn(s, STRATEGIES.turtle(s));
        for (const e of events) if (e.type === 'shot' && shown[e.index] != null) { expect(e.zone).toBe(shown[e.index]); checked++; }
        s = state;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('a settled aim slips far counters in the duel, not in expeditions or the lessons at aim 0', () => {
    const duel = createBattle(3);
    const at = (aim, extra = {}) => parryDamage({ ...duel, ...extra, distance: 'far', enemy: { ...duel.enemy, aim } }, { counterBonus: 0, preciseBonus: 0 });
    expect(at(0)).toBe(ARCHER.counter.far);
    expect(at(2)).toBe(ARCHER.counter.far - 2 * ARCHER.aimCounterCut);
    expect(at(4)).toBeGreaterThanOrEqual(1);
    expect(at(4, { encounter: { id: 'any' } })).toBe(ARCHER.counter.far);
  });
});
