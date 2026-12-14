import { expect, it } from 'vitest';
import { analysePlan, createBattle, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';

function make(fighter, names, zones, target = 4) {
  const battle = createBattle(42, { fighter, expeditionDeck: names, run: {}, fatigue: false });
  battle.intent = { patternId: 'charge', shots: [{ weights: { [target]: 1 } }] };
  const plan = { ...emptyPlan(), focus: true, covers: zones.map((zone, i) => ({ source: 'c' + (i + 1), zone })) };
  return { battle, plan };
}

it.each([
  ['hero', ['assist'], [4]], ['karna', ['assist'], [4]], ['sera', ['wide'], [4]],
  ['ines', ['assist', 'assist'], [4, 5]], ['liv', ['cut'], [4]],
])('%s previews, spends and logs its own reserve', (id, cards, zones) => {
  const { battle, plan } = make(id, cards, zones);
  const base = analysePlan(battle, { ...plan, focus: false });
  const a = analysePlan(battle, plan);
  expect(a.focus.id).toBe(id);
  expect(a.valid).toBe(true);
  if (id === 'karna') expect(a.counterBonus).toBe(base.counterBonus + 6);
  else expect(a.parryChance[4]).toBeGreaterThan(base.parryChance[4]);
  if (id === 'sera') expect(a.cost).toBe(1);
  const { state, events } = commitTurn(battle, plan);
  expect(events.find(e => e.type === 'shot').chance).toBe(a.parryChance[4]);
  expect(battle.pilot.charge).toBe(2);
  expect(state.pilot.charge).toBe(0);
  expect(state.log.at(-1).plan.focus).toBe(true);
  expect(analysePlan(state, { ...emptyPlan(), focus: true }).valid).toBe(false);
});

it('can charge from an outer catch but never substitutes for precise against red', () => {
  const { battle, plan } = make('liv', ['cut'], [4], 5);
  battle.pilot.charge = 0;
  expect(commitTurn(battle, { ...plan, focus: false }).state.pilot.charge).toBe(2);
  battle.pilot.charge = 2;
  battle.intent.shots = [{ weights: { 4: 1 }, red: 4 }];
  expect(analysePlan(battle, plan).shots[0].parry).toBe(0);
  expect(commitTurn(battle, plan).events[1].kind).toBe('hit');
});

it('can actually activate the swordswoman signature with an ordinary point', () => {
  const { battle, plan } = make('hero', ['assist', 'scarfBreak'], [4]);
  plan.followup = 'c2';
  expect(analysePlan(battle, plan).followup.possible).toBe(true);
  expect(commitTurn(battle, plan).events.some(e => e.type === 'followup')).toBe(true);
});

it('compares center, edge and connection without counting overlap twice', () => {
  const { battle, plan } = make('liv', ['cut', 'assist', 'precise'], [4, 5]);
  plan.focus = false;
  const linked = analysePlan(battle, plan);
  expect(linked.parryChance[4]).toBeCloseTo(.9);
  expect(linked.parryChance[5]).toBeCloseTo(.9);
  expect(linked.parryChance[7]).toBeCloseTo(.6);
  expect(analysePlan(battle, { covers: [{ source: 'c1', zone: 4 }, { source: 'c3', zone: 5 }] }).parryChance[4]).toBeCloseTo(.5);
});

it('pays the linked reserve and the relay together on the next turn', () => {
  const { battle, plan } = make('ines', ['assist', 'assist'], [4, 5]);
  battle.pilot.techEnergy = 1;
  battle.intent.shots.push({ weights: { 5: 1 } });
  const { state } = commitTurn(battle, plan);
  expect(state.energy).toBe(battle.energy + 2);
  expect(state.pilot.techEnergy).toBe(0);
  expect(state.pilot.focusEnergy).toBeUndefined();
});
