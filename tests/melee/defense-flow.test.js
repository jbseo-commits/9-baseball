import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { defenseBeats } from '../../src/melee/stage/defense-flow.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';

const card = (center, cells, shape, trained = false, precise = false) => ({ center, cells, shape, trained, precise });
const defense = { cards: [card(1, [1], 'point', false, true), card(4, [1, 3, 4, 5, 7], 'cross', true)], links: [[1, 4]] };
const volley = { type: 'volley', distance: 'close', defense };
const shot = (index, zone, kind = 'guard', rest = {}) => ({
  type: 'shot', index, zone, kind, profile: 'rush', playerDamage: kind === 'hit' ? 8 : 0,
  enemyDamage: kind === 'parry' ? 16 : 0, playerHp: 100, enemyHp: 120, ...rest,
});
const select = (script, type) => script.cues.filter((cue) => cue.type === type);
const actorAt = (script, t) => t - frozenBefore(script, t);

describe('chained defensive choreography', () => {
  it('attributes intensity to the cards that meet the actual shots, using centres for CONNECT', () => {
    const a = shot(0, 1, 'parry', { precise: true });
    const b = shot(1, 7);
    const c = shot(2, 7);
    const beats = defenseBeats([volley, a, b, c], defense);
    expect(beats.get(a)).toMatchObject({ intensity: 0, shape: 'point', linked: false });
    expect(beats.get(b)).toMatchObject({ intensity: 3, shape: 'cross', linked: true });
    expect(beats.get(c)).toMatchObject({ intensity: 3, shape: 'cross', linked: false, more: false });
    // The same hits do not earn a link or training from another card placed elsewhere.
    const elsewhere = { cards: [card(1, [1], 'point', false, true), card(7, [7], 'point'), card(4, [4], 'point', true)], links: [[1, 4]] };
    expect(defenseBeats([a, b], elsewhere).get(b)).toMatchObject({ intensity: 1, shape: 'point', linked: false });
  });

  it.each([
    shot(2, 5, 'hit'), shot(2, 5, 'evade'), shot(2, 1, 'parry', { finisher: true }),
    { type: 'interrupt' }, { type: 'cancel' }, { type: 'enemyPhase' }, { type: 'turn' },
  ])('starts over after %j', (breakBeat) => {
    const first = shot(0, 3), second = shot(1, 4), third = shot(3, 7), fourth = shot(4, 5);
    const beats = defenseBeats([first, second, breakBeat, third, fourth], defense);
    expect(beats.has(breakBeat)).toBe(false);
    expect(beats.get(second)).toMatchObject({ count: 2, more: false });
    expect(beats.get(third)).toMatchObject({ count: 1, more: true, linked: false });
  });

  it('settles the close counter on the correct ward before the next sweep even across hit-stop', () => {
    const events = [volley, shot(0, 1, 'parry', { precise: true, enemyHp: 104 }),
      shot(1, 7, 'parry', { heavy: true, enemyHp: 88 }), shot(2, 5, 'guard', { enemyHp: 88 }), { type: 'turn' }];
    const script = compileTurn(events);
    const original = compileTurn(events, { defenseFlow: false });
    const lunges = select(script, 'lunge');
    const cuts = select(script, 'exchangeCut');
    const sweeps = select(script, 'wardSweep');
    expect(lunges).toHaveLength(2);
    expect(cuts).toHaveLength(2);
    const poses = select(script, 'pose').filter((c) => c.actor === 'hero');
    for (const [index, lunge] of lunges.entries()) {
      const restore = poses.find((c) => c.t > cuts[index].t && c.pose === `hero-ward-${events[index + 1].zone}`);
      const sweep = sweeps.find((c) => c.from === events[index + 1].zone);
      expect(lunge.tight).toBe(true);
      expect(actorAt(script, restore.t) - actorAt(script, lunge.t)).toBeCloseTo(lunge.dur, 3);
      expect(sweep.t).toBeGreaterThanOrEqual(restore.t);
      expect(poses.filter((c) => c.t > cuts[index].t && c.t < sweep.t).some((c) => c.pose === 'hero-ready')).toBe(false);
    }
    expect(select(script, 'hp').map(({ t, ...c }) => c)).toEqual(select(original, 'hp').map(({ t, ...c }) => c));
    expect(poses.at(-1).pose).toBe('hero-idle-a');
    expect(select(script, 'phase').at(-1).phase).toBe('plan');
  });

  it('preserves native launch and return contacts across a transition out of an authored volley', () => {
    const socket = { at: 0.04 };
    const pattern = { index: 0, tellSeconds: 0.4, flightMs: 260, secondContactMs: 520, reattachMs: 800,
      releases: [socket], release: 'release', recovery: 'recovery', releaseSeconds: 0.29, recoverSeconds: 0.24 };
    const events = [volley, shot(0, 4, 'guard', { visual: { pattern, socket, first: true } }),
      shot(1, 7, 'parry', { visual: { pattern, socket, returning: true } }), shot(2, 5), { type: 'turn' }];
    const script = compileTurn(events);
    const legacy = compileTurn(events, { defenseFlow: false });
    for (const type of ['ordnance', 'contact']) expect(select(script, type).slice(0, 2)).toEqual(select(legacy, type).slice(0, 2));
    expect(select(script, 'ordnance').some((c) => c.back)).toBe(false);
    expect(select(script, 'wardSweep').some((c) => c.from === 7 && c.to === 5)).toBe(true);
    expect(select(script, 'exchangeCut')).toHaveLength(1);
  });

  it('starts a triggered shield stance from the last ward, even if an earlier shot unlocked it', () => {
    const script = compileTurn([volley, shot(0, 3, 'parry'), shot(1, 5),
      { type: 'followup', kind: 'shieldHold', zone: 3, name: '성벽 유지' }, { type: 'turn' }]);
    const lastContact = select(script, 'contact').at(-1);
    const step = select(script, 'wardSweep').find((c) => c.t > lastContact.t);
    expect(step).toMatchObject({ from: 5, to: 4 });
  });

  it('single catches keep their original timing and do not gain chain cues', () => {
    const events = [volley, shot(0, 4), { type: 'turn' }];
    expect(compileTurn(events)).toEqual(compileTurn(events, { defenseFlow: false }));
  });

  it('passes only the placed cards and real centres to the stage without changing the resolved HP', () => {
    const state = withPrecise(createBattle(15, { expeditionDeck: ['wide+', 'cut', 'assist'], startDistance: 'close' }));
    const wide = state.hand.find((uid) => state.cards[uid].kind === 'wide');
    state.intent.shots = [4, 5, 3].map((zone) => ({ zone, weights: { [zone]: 1 }, red: null, profile: 'rush' }));
    const plan = { ...emptyPlan(), covers: [{ source: wide, zone: 4 }, { source: PRECISE_SOURCE, zone: 5 }] };
    const result = commitTurn(state, plan);
    expect(result.events[0].defense).toMatchObject({
      cards: [card(5, [5], 'point', false, true), card(4, [3, 4, 5], 'row', true)], links: [[5, 4]],
    });
    expect(select(compileTurn(result.events), 'hp').at(-1)).toMatchObject({ player: result.state.player.hp, enemy: result.state.enemy.hp });
  });
});
