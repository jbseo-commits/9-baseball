import { describe, it, expect } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { FIGHTERS } from '../../src/melee/engine/fighters.js';
import { createBattle, commitTurn } from '../../src/melee/engine/battle.js';
import { trySignature } from '../../src/melee/campaign/first-exchange.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { trialDay, trialRoute, startTrial, trialBattle, settleTrial, claimBell, recordTrial, personalBest, trialScore } from '../../src/melee/campaign/night-trial.js';

const day = '2026-12-15';
const assets = async stop => loadEncounter(stop.id, stop.backdrop);
const open = (run, art) => {
  const { seedInput, encounterAssets, runMods, ...options } = trialBattle(run, art);
  return createBattle(seedInput, { ...options, encounter: encounterAssets.encounter, run: runMods });
};

it('rolls over at Seoul midnight and pins the route by date', () => {
  expect(trialDay(Date.parse('2026-12-15T14:59:59Z'))).toBe(day);
  expect(trialDay(Date.parse('2026-12-15T15:00:00Z'))).toBe('2026-12-16');
  expect(trialRoute(day)).toEqual(trialRoute(day));
  expect(trialRoute(day)).not.toEqual(trialRoute('2026-12-16'));
});

it('offers a real ground attack on all four opening boards for the two shadow decks', async () => {
  const openings = new Map();
  for (let i = 1; i < 31; i++) {
    const stamp = '2026-12-' + String(i).padStart(2, '0');
    openings.set(trialRoute(stamp)[0].id, stamp);
  }
  expect(openings.size).toBe(4);
  for (const stamp of openings.values()) {
    const art = await assets(trialRoute(stamp)[0]);
    for (const slot of [2, 3]) {
      const b = open(startTrial(stamp, 'ines', slot), art);
      expect(b.intent.shots.some(s => s.ground)).toBe(true);
      expect(b.pilot.tech.capstone).toBeTruthy();
    }
  }
});

it('opens a playable mastery opportunity for every loadout on all four opening boards', async () => {
  const ids = new Set();
  for (const date of [19, 22, 25, 29]) {
    const stamp = '2026-12-' + date;
    const first = trialRoute(stamp)[0];
    ids.add(first.id);
    const art = await assets(first);
    for (const { id } of FIGHTERS) for (let slot = 0; slot < 4; slot++) {
      const b = open(startTrial(stamp, id, slot), art);
      const suggestion = trySignature(b);
      expect(suggestion, id + slot + first.id).toBeTruthy();
      const { state } = commitTurn(b, { ...suggestion.plan, mastery: true });
      expect(state.log[0].plan.mastery).toBe(b.pilot.tech.capstone.name);
    }
  }
  expect(ids.size).toBe(4);
});

describe('same seed, three real fights', () => {
  it.each(FIGHTERS)('$name can take each finished deck through the route without touching campaign progress', async ({ id }) => {
    const route = trialRoute(day);
    const foes = await Promise.all(route.map(assets));
    expect(foes.map(a => a.encounter.tier)).toEqual(['normal', 'elite', 'boss']);
    for (let lane = 0; lane < 4; lane++) {
      let run = startTrial(day, id, lane);
      for (const [i, foe] of foes.entries()) {
        const initial = open(run, foe);
        expect(initial.player.hp).toBe(run.hp);
        expect(initial.enemy.id).toBe(route[i].id);
        expect(initial.pilot.relics).toEqual(['flask', ...run.relics]);
        expect(settleTrial(run, initial)).toBe(run);
        let b = initial;
        while (b.phase === 'plan' && b.turn <= 40) b = commitTurn(b, STRATEGIES.greedy(b)).state;
        run = settleTrial(run, b);
        expect(run.rounds).toHaveLength(i + 1);
        expect(settleTrial(run, b)).toBe(run);
        expect(run.hp).toBe(b.player.hp);
        if (run.stage === 'finish') break;
        expect(claimBell(run, 'flask')).toBe(run);
        run = claimBell(run, i === 0 ? 'knot' : 'thorn-knot');
      }
      expect(run.stage).toBe('finish');
      expect(trialScore(run)).toBeGreaterThanOrEqual(0);
    }
  });
});

it('scores actual outcomes, permits a single rest and never overwrites a better or later record', async () => {
  const run = startTrial(day, 'liv', 0);
  const fight = open(run, await assets(trialRoute(day)[0]));
  const result = settleTrial(run, { ...fight, phase: 'won', player: { ...fight.player, hp: 45 },
    stats: { ...fight.stats, hits: 1, turns: 3 }, log: [{ plan: { finisher: true } }] });
  expect(trialScore(result)).toBe(1060);
  const recovered = claimBell(result, 'rest');
  expect(recovered.hp).toBe(75);
  expect(claimBell(recovered, 'rest')).toBe(recovered);
  const lost = settleTrial(run, { ...fight, phase: 'lost' });
  expect(trialScore(lost)).toBe(0);
  const data = new Map();
  const store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const end = { ...result, stage: 'finish' };
  expect(recordTrial(result, store)).toBeNull();
  expect(recordTrial(end, store).improved).toBe(true);
  expect(recordTrial(lost, store).best).toBe(1060);
  expect(personalBest(day, 'hero', store)).toBeNull();
  expect(personalBest('2026-12-16', 'liv', store)).toBeNull();
  expect(recordTrial({ ...end, day: '2026-12-14' }, store).saved).toBe(false);
  expect(personalBest(day, 'liv', store)).toBe(1060);
  expect(data.size).toBe(1);
  expect(recordTrial(end, { getItem() { throw new Error('private'); } }).saved).toBe(false);
  expect(personalBest(day, 'liv', { getItem: () => '{' })).toBeNull();
});
