import { expect, it } from 'vitest';
import { CARD_DEFS, UPGRADED_DEFS } from '../../src/melee/engine/content.js';
import { cardRarity } from '../../src/melee/engine/depth-cards.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const play = (distance, zones, hp) => {
  const battle = createBattle(3, { fighter: 'hero', startDistance: distance, expeditionDeck: ['precise', 'scarfBreak', 'assist'] });
  if (hp) battle.enemy.hp = hp;
  battle.intent = { ...battle.intent, retreat: false, shots: zones.map(zone => ({ weights: { [zone]: 1 } })) };
  const uid = kind => battle.hand.find(id => battle.cards[id].kind === kind);
  const plan = { ...emptyPlan(), covers: [{ source: uid('precise'), zone: 4 }], followup: uid('scarfBreak') };
  expect(analysePlan(battle, plan).valid).toBe(true);
  return commitTurn(battle, plan);
};

it('is a 고급 card, not a 전설 finisher', () => {
  expect(cardRarity(CARD_DEFS.scarfBreak)).toBe('uncommon');
  expect(cardRarity(CARD_DEFS.ironPoint)).toBe('rare');
  expect(UPGRADED_DEFS.scarfBreak).toMatchObject({ cost: 0, damage: 6, rarity: 'uncommon' });
});

it.each([['far', 'mid'], ['mid', 'close']])('steps in from %s, cuts for 6 once, then discounts the next point guard', (from, to) => {
  const { events, state } = play(from, [4]);
  const hit = events.find(e => e.type === 'followup');
  expect(hit).toMatchObject({ kind: 'scarfBreak', enemyDamage: 6 });
  expect(state.distance).toBe(to);
  expect(state.pilot.opening).toBe('scarfBreak');
  for (const reducedMotion of [false, true]) {
    const { cues } = compileTurn(events, { doctrineArt: true, exchangeMoves: FIGHTER_ART.hero.exchangeMoves, reducedMotion });
    const dash = cues.filter(c => c.type === 'dash');
    expect(dash).toHaveLength(1);
    expect(dash[0].to).toBe(to);
    const paid = cues.filter(c => c.type === 'number' && c.actor === 'archer' && c.value === 6);
    expect(paid).toHaveLength(1);
    // 닿기 전에 베지 않는다
    expect(paid[0].t).toBeGreaterThanOrEqual(dash[0].t + dash[0].dur - .002);
  }
});

it.each([['far','mid'], ['mid','close']])('lands a lethal ripple from %s before showing the last 6 damage', (from,to) => {
  const counter = play(from,[4]).events.find(e => e.type === 'shot').enemyDamage;
  const { events, state } = play(from,[4],counter + 6);
  expect(state.phase).toBe('won');
  expect(events.some(e => e.type === 'move')).toBe(false);
  expect(state.distance).toBe(from);
  for (const reducedMotion of [true,false]) {
    const { cues } = compileTurn(events, { doctrineArt:true, reducedMotion });
    const dash = cues.filter(e => e.type === 'dash');
    const kill = cues.filter(e => e.type === 'number' && e.lethal);
    expect(dash).toHaveLength(1);
    expect(dash[0].to).toBe(to);
    expect(kill).toHaveLength(1);
    expect(kill[0].value).toBe(6);
    expect(dash[0].t + dash[0].dur).toBeCloseTo(kill[0].t, 2);
  }
});

it('does nothing when an arrow gets through', () => {
  const { events, state } = play('mid', [4, 0]);
  expect(events.some(e => e.type === 'followup')).toBe(false);
  expect(state.distance).toBe('mid');
});
