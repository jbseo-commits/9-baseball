import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { buildExchangeReview, NINE_ZONE_REVIEW_DECK, prepareNineZoneReview } from '../../src/melee/campaign/exchange-review.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

async function start() {
  const { encounter } = await loadEncounter('ASH-E02', 'grave');
  return prepareNineZoneReview(createBattle(18, {
    encounter: buildExchangeReview(encounter, 9), expeditionDeck: NINE_ZONE_REVIEW_DECK, startDistance: 'mid',
  }));
}

describe('nine-zone defense review', () => {
  it.each([2, 3])('resolves and returns to planning after placing %i trained cards', async (guards) => {
    const state = await start();
    const covers = state.hand.slice(0, guards).map((source, index) => ({ source, zone: 1 + index * 3 }));
    const plan = { ...emptyPlan(), covers };
    const analysis = analysePlan(state, plan);
    expect(analysis).toMatchObject({ valid: true, cost: guards * 2, connect: guards - 1 });
    expect(analysis.baseChance).toBeGreaterThan(analysePlan(state, emptyPlan()).baseChance);

    const resolved = commitTurn(state, plan);
    const shots = resolved.events.filter(({ type }) => type === 'shot');
    expect(shots.map(({ zone }) => zone)).toEqual([1, 0, 2, 4, 3, 5, 7, 6, 8]);
    expect(shots.filter(({ kind }) => kind === 'hit')).toHaveLength(guards === 3 ? 0 : 3);
    expect(resolved.state.player.hp === state.player.hp).toBe(guards === 3);

    const script = compileTurn(resolved.events, { drawnParry: true });
    const contacts = script.cues.filter(({ type }) => type === 'contact');
    const projectiles = script.cues.filter(({ type, back }) => type === 'ordnance' && !back);
    expect(contacts.map(({ zone, kind }) => [zone, kind])).toEqual(shots.map(({ zone, kind }) => [zone, kind]));
    expect(projectiles).toHaveLength(9);
    for (const cue of script.cues.filter(({ type, pose }) => type === 'pose' && pose.startsWith('hero-parry-'))) {
      const contact = contacts.findLast((contact) => contact.t < cue.t);
      expect(contact.kind).toBe('parry');
      expect(cue.t - contact.t).toBeCloseTo(0.02, 3);
    }
    for (const contact of contacts) {
      const launch = projectiles.find(({ shot }) => shot === contact.shot);
      expect(launch.t + launch.dur).toBeCloseTo(contact.t, 3);
    }
    expect(Number.isFinite(script.duration)).toBe(true);
    expect(script.cues.filter(({ type }) => type === 'phase').at(-1).phase).toBe('plan');
    expect(script.cues.some(({ text }) => text === '9존 연속 방어')).toBe(guards === 3);
  });
});
