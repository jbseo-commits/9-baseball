// The expedition inside the melee battle screen: the bots know the evade card, and the overhead 3x3 intent grid marks
// ground attacks, the red target and covered cells the way the battle resolves them.
import { describe, expect, it } from 'vitest';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { PRECISE_SOURCE, analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { STRATEGIES, candidatePlans } from '../../src/melee/engine/bots.js';
import { intentCells } from '../../src/melee/ui/App.jsx';

const precise = (zone) => ({ source: PRECISE_SOURCE, zone });
const next = (state, additions) => commitTurn(state, { ...emptyPlan(), ...additions });

async function foe(id, startDistance = 'far', seed = 6) {
  const region = REGIONS.find((r) => r.id === ENEMIES[id].family);
  const { encounter } = await loadEncounter(id, region.backdrop);
  return { encounter, state: createBattle(seed, { startDistance, encounter }) };
}

/** The boss after its stance change, facing a marked ground attack (the same setup as campaign.test.js). */
async function groundTurn() {
  const { state } = await foe('BELL-B01', 'close');
  state.enemy.hp = 56;
  const first = next(state, { covers: [precise(4)], finisher: true });
  expect(first.state.intent.shots[0]).toMatchObject({ ground: true });
  return first.state;
}

describe('expedition bots', () => {
  it('offer and pick the evade card on a ground turn', async () => {
    const state = await groundTurn();
    expect(candidatePlans(state).some(({ plan }) => plan.evade)).toBe(true);
    expect(STRATEGIES.greedy(state).evade).toBe(true);
  });

  it('never offer the evade card when no ground attack is marked', async () => {
    const { state } = await foe('BELL-N01');
    expect(state.intent.shots.some((s) => s.ground)).toBe(false);
    expect(candidatePlans(state).some(({ plan }) => plan.evade)).toBe(false);
  });

  it('beat a ground-attack enemy that the bot used to lose to', async () => {
    for (let seed = 1; seed <= 5; seed++) {
      let { state } = await foe('NAIL-N03', 'far', seed * 7919);
      for (let t = 0; t < 60 && state.phase === 'plan'; t++) state = commitTurn(state, STRATEGIES.greedy(state)).state;
      expect(state.phase, `seed ${seed}`).toBe('won');
    }
  });
});

describe('overhead intent grid', () => {
  it('hatches the ground cell and shows it evaded only with the evade card', async () => {
    const state = await groundTurn();
    const zone = state.intent.shots[0].zone;
    const open = intentCells(state, analysePlan(state, emptyPlan()));
    expect(open[zone]).toMatchObject({ ground: true, evaded: false, shots: [0] });
    const dodged = intentCells(state, analysePlan(state, { ...emptyPlan(), evade: true }));
    expect(dodged[zone]).toMatchObject({ ground: true, evaded: true });
    // a card on the ground cell does not protect it (battle.js: ground = evade or hit), so it is not lit as covered
    const carded = analysePlan(state, { ...emptyPlan(), covers: [precise(zone)] });
    expect(carded.valid).toBe(true);
    expect(intentCells(state, carded)[zone]).toMatchObject({ ground: true, covered: false });
    expect(next(state, { covers: [precise(zone)] }).events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'hit' });
  });

  it('marks every aimed cell, numbers each shot once, and counts the red target covered only under the precise catch', async () => {
    let { state } = await foe('BELL-E02');
    for (let t = 0; t < 6 && !state.intent.shots.some((s) => s.red != null); t++) state = next(state, {}).state;
    const cells = intentCells(state, analysePlan(state, emptyPlan()));
    expect(cells.flatMap((c) => c.shots).sort()).toEqual(state.intent.shots.map((_, i) => i));
    for (const s of state.intent.shots) {
      if (s.ground) continue;
      if (s.red != null) expect(cells[s.red]).toMatchObject({ red: true, covered: false });
      else for (const z of Object.keys(s.weights)) expect(cells[z].w).toBeGreaterThan(0);
    }
    const red = state.intent.shots.find((s) => s.red != null);
    expect(red).toBeDefined();
    const caught = intentCells(state, analysePlan(state, { ...emptyPlan(), covers: [precise(red.red)] }));
    expect(caught[red.red].covered).toBe(true);
  });
});
