import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { createGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { bodyMarks, previewFlights } from '../../src/melee/stage/body-marks.js';

// One mark per zone on the hero's body: open brackets with the shot numbers where a shot is aimed, closed into a frame
// once a card answers every shot there. No card-order numbers: the only numbers on the body are the shot order.

const marksFor = (state, plan = emptyPlan()) => bodyMarks(state, analysePlan(state, plan));
async function foe(id) {
  const region = REGIONS.find((entry) => entry.id === ENEMIES[id].family);
  const { encounter } = await loadEncounter(id, region.backdrop);
  return createBattle(6, { encounter });
}

describe('hero body marks', () => {
  it('numbers every aimed shot once, in volley order, and answers nothing before a card is placed', () => {
    const duel = createBattle(11);
    const marks = marksFor(duel);
    const numbers = marks.flatMap((m) => m.shots).sort((a, b) => a - b);
    expect(numbers).toEqual(duel.intent.shots.map((_, i) => i + 1).filter((n) => !duel.intent.shots[n - 1].ground));
    expect(marks.some((m) => m.answered)).toBe(false);
    // every landing is drawn before planning: no arrow can stray to a cell without its number
    expect(marks.every((m) => m.shots.length || m.maybe === 0)).toBe(true);
    for (const shot of duel.intent.shots.filter((x) => !x.ground)) expect(Object.keys(shot.weights)).toHaveLength(1);
  });

  it('keeps a piercing shot open under a guard and closes it only for the precise catch', () => {
    const pierce = createGatePractice(2, 'hero'); // shot 1 pierces zone 2
    expect(marksFor(pierce)[2]).toMatchObject({ shots: [1], red: true, answered: false });
    const assist = pierce.hand.find((uid) => pierce.cards[uid].kind === 'assist');
    expect(marksFor(pierce, { ...emptyPlan(), covers: [{ source: assist, zone: 2 }] })[2]).toMatchObject({ card: true, precise: false, answered: false });
    expect(marksFor(pierce, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] })[2]).toMatchObject({ precise: true, answered: true });
  });

  it('frames a card that guards a zone no shot is aimed at', () => {
    const duel = createBattle(11);
    const empty = marksFor(duel).findIndex((m) => !m.shots.length);
    const marks = marksFor(withPrecise(duel), { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: empty }] });
    expect(marks[empty]).toMatchObject({ shots: [], card: true, answered: true });
  });

  it('leaves ground attacks off the body', async () => {
    const state = await foe('NAIL-N03');
    expect(state.intent.shots.every((shot) => shot.ground)).toBe(true);
    expect(marksFor(state).every((m) => !m.shots.length && m.maybe === 0)).toBe(true);
  });

  it.each([true, false])('keeps the floor target on the result label when evade=%s', async evade => {
    const battle = await foe('NAIL-N03');
    const { events } = commitTurn(battle, { ...emptyPlan(), evade });
    const contacts = compileTurn(events).cues.filter(c => c.type === 'contact');
    expect(contacts.length).toBeGreaterThan(0);
    for (const contact of contacts) {
      expect(contact).toMatchObject({ ground: true, kind: evade ? 'evade' : 'hit' });
    }
    const ordinary = commitTurn(createBattle(11), emptyPlan());
    const aimed = compileTurn(ordinary.events).cues.find(c => c.type === 'contact');
    expect(aimed).toBeDefined();
    expect(aimed.ground).toBeFalsy();
  });

  it('keeps only the first shot once a boss special is cut off, with no dots left for the cancelled ones', async () => {
    const base = await foe('BELL-B01');
    const prepared = { ...base, turn: 4, intent: { draws: { special: { remaining: [0] } } } };
    const state = { ...prepared, intent: encounterIntent(prepared) };
    const first = state.intent.shots[0].zone;
    const marks = marksFor(withPrecise(state), { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: first }] });
    expect(marks.flatMap((m) => m.shots)).toEqual([1]);
    expect(marks.filter((m) => m.zone !== first).every((m) => m.maybe === 0)).toBe(true);
  });

  it('agrees with the overhead 3x3: a guard under a ground attack does not lock the zone until the evade is planned', async () => {
    const base = await foe('NAIL-N03');
    const ground = { ground: true, zone: 6, profile: 'drop', red: null, weights: {}, visual: { pattern: { zones: [6] } } };
    const mixed = { ...base, intent: { ...base.intent, special: undefined, shots: [ground, { weights: { 6: 1 }, profile: 'rush', red: null }] } };
    const guard = mixed.hand.find((uid) => ['wide', 'cut', 'assist'].includes(mixed.cards[uid].kind)) ?? withPrecise(mixed).hand.at(-1);
    const cover = { source: guard, zone: 6 };
    expect(marksFor(mixed, { ...emptyPlan(), covers: [cover] })[6]).toMatchObject({ shots: [2], card: true, answered: false });
    expect(marksFor(mixed, { ...emptyPlan(), covers: [cover], evade: true })[6].answered).toBe(true);
  });
});

describe('visible flight previews', () => {
  it('shows public targets and card responses with distinct flight profiles', () => {
    const battle = createGatePractice(2, 'hero');
    const plan = { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] };
    const flights = previewFlights(battle.intent, analysePlan(battle, plan));
    expect(flights).toMatchObject([
      { zone: 2, red: true, answered: true },
      { zone: 5, red: false, answered: false },
    ]);
  });

  it('retains authored socket geometry, omits floor shots and stops at the interrupt', async () => {
    const base = await foe('BELL-B01');
    const prepared = { ...base, turn: 4, intent: { draws: { special: { remaining: [0] } } } };
    const battle = { ...prepared, intent: encounterIntent(prepared) };
    const first = battle.intent.shots[0];
    const plan = { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: first.zone }] };
    const flights = previewFlights(battle.intent, analysePlan(withPrecise(battle), plan));
    expect(flights).toHaveLength(1);
    expect(flights[0]).toMatchObject({ zone: first.zone, socket: first.visual.socket.point, travel: first.visual.pattern.travel });
    expect(previewFlights((await foe('NAIL-N03')).intent)).toEqual([]);
  });
});

it('keeps all moving sockets on the actor during camera changes and highlights only the latest contact', () => {
  const stage = Object.create(MeleeStage.prototype);
  const shapes = [], rings = [];
  const zones = Array.from({ length: 9 }, (_, i) => ({ x: 12 * i, y: 20 }));
  Object.assign(stage, {
    script: {}, camera: { mode: 'plan' }, dimTarget: 0.4, heroZones: () => zones,
    bodyContact: { zone: 5, kind: 'guard', at: 1 },
    overlay: {
      clear() { shapes.length = 0; rings.length = 0; },
      poly(points) { shapes.push(points); return this; },
      rect(x, y) { rings.push([x, y]); return this; },
      fill() { return this; },
    },
  });
  stage.drawOverlay(1.05);
  expect(new Set(shapes.map(([x]) => x))).toEqual(new Set(zones.map(z => z.x)));
  expect(rings.length).toBeGreaterThan(0);
  expect(rings.every(([x]) => Math.abs(x - zones[5].x) <= 6)).toBe(true);
  zones[5].x += 3;
  stage.drawOverlay(1.3);
  expect(shapes.some(([x]) => x === zones[5].x)).toBe(true);
  expect(rings).toHaveLength(0);
});
