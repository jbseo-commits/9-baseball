// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import {
  RELICS, chooseEarlyCamp, chooseRunRelic, chooseRunReward, chooseRunRoute, chooseRunTree, createRun,
  earlyCampPaths, finishRunStop, readDeckRun, relicOptions, rewardPaths, routeOptions, runBattleMods,
  saveDeckRun, upgradedEntry,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { runTreeOffers, TECH_MILESTONES } from '../../src/melee/campaign/tech-trees.js';
import { RUN_TUNING } from '../../src/melee/engine/content.js';

afterEach(() => localStorage.clear());

const win = { player: { hp: 45 }, log: [] };
const elite = () => ({ ...createRun('sera', 11), index: 2, hp: 47 });
function reload(run) {
  expect(saveDeckRun(run)).toBe('saved');
  return readDeckRun(run.fighter);
}

it.each([['hero', 'red-oath'], ['liv', 'hinge-hook']])(
  'keeps all ten fights, growth, relics and the loan when %s camps before every elite',
  (fighter, doctrine) => {
    let run = createRun(fighter, 22, null, doctrine);
    const actions = { 2: { rest: true }, 5: { upgrade: 0 }, 8: { remove: 0 } };
    for (let i = 0; i < 10; i += 1) {
      expect(run.index).toBe(i);
      const schedule = expeditionBattles(run.seed, run);
      expect(schedule).toHaveLength(10);
      if (actions[i]) {
        const before = run;
        const loan = runBattleMods(before, schedule[i]).loan;
        if (i === 2) expect(loan).toBeTruthy();
        expect(earlyCampPaths(before)).toContain(Object.keys(actions[i])[0]);
        run = reload(chooseEarlyCamp(before, i, actions[i]));
        expect(run.index).toBe(i);
        expect(runBattleMods(run, schedule[i]).loan).toBe(loan);
        expect(earlyCampPaths(run)).toEqual([]);
        expect(chooseEarlyCamp(run, i, { remove: 1 })).toBe(run);
        if (i === 2) expect(run.hp).toBe(before.hp + RUN_TUNING.restHeal);
        if (i === 5) expect(run.deck[0]).toBe(upgradedEntry(before, 0));
        if (i === 8) expect(run.deck).toEqual(before.deck.slice(1));
      } else {
        expect(earlyCampPaths(run)).toEqual([]);
      }

      run = finishRunStop(run, i, schedule, win);
      if (i === 9) break;
      if (actions[i]) {
        run = reload(run);
        expect(run).toMatchObject({ index: i, pending: true, relicPending: true });
        expect(run.fieldPrep).toBeUndefined();
        expect(chooseRunReward(run, i, schedule[i], { rest: true })).toBe(run);
      }
      if (TECH_MILESTONES.includes(i + 1)) {
        const [node] = runTreeOffers(run);
        expect(node).toBeDefined();
        if (i === 5) expect(chooseRunRelic(run, i, relicOptions(run)[0].id)).toBe(run);
        run = chooseRunTree(run, i, node.id);
      }
      if (run.relicPending) run = chooseRunRelic(run, i, relicOptions(run)[0].id);
      if (actions[i]) {
        expect(run).toMatchObject({ pending: false, index: i + 1 });
        expect(schedule[run.index].endOfAct).toBe(true);
        expect(chooseRunReward(run, i, schedule[i], { remove: 0 })).toBe(run);
      } else {
        const [road] = routeOptions(run);
        if (road) run = chooseRunRoute(run, i, road);
        expect(rewardPaths(run, schedule[i])).toContain('card');
        run = chooseRunReward(run, i, schedule[i], i === 1 ? { field: true } : null);
      }
    }
    expect(run.finished).toBe(true);
    expect(run.tree).toHaveLength(TECH_MILESTONES.length);
    expect(run.relics).toHaveLength(5);
    expect(run.camps).toEqual({
      2: { when: 'early', action: 'rest' },
      5: { when: 'early', action: 'upgrade' },
      8: { when: 'early', action: 'remove' },
    });
  },
);

it('rejects stale, mixed, unavailable and out-of-range early choices without consuming the camp', () => {
  const run = elite();
  for (const blocked of [
    { pending: true }, { finished: true }, { failed: true }, { relicPending: true }, { deck: null },
    { index: -1 }, { index: 0 }, { index: 3 }, { index: 9 }, { index: 10 },
  ]) expect(earlyCampPaths({ ...run, ...blocked })).toEqual([]);
  expect(chooseEarlyCamp(run, 1, { rest: true })).toBe(run);
  for (const choice of [null, {}, { skip: true }, { field: true }, { rest: true, remove: 1 },
    { upgrade: -1 }, { upgrade: '1' }, { remove: 0.5 }, { remove: run.deck.length }]) {
    expect(chooseEarlyCamp(run, 2, choice)).toBe(run);
  }
  const closed = { ...run, hp: 100, deck: Array(RUN_TUNING.minDeck).fill('wide+') };
  expect(earlyCampPaths(closed)).toEqual([]);
  expect(chooseEarlyCamp(closed, 2, { rest: true })).toBe(closed);
});

it('moves the equipped slot on an early removal and clears it on removal of the technique itself', () => {
  const run = { ...elite(), deck: [...elite().deck, 'shieldHold'], technique: elite().deck.length };
  expect(chooseEarlyCamp(run, 2, { remove: 0 }).technique).toBe(run.technique - 1);
  expect(chooseEarlyCamp(run, 2, { remove: run.technique }).technique).toBeUndefined();
});

it.each([
  ['rest', { rest: true }], ['upgrade', { upgrade: 0 }], ['remove', { remove: 0 }], ['skip', null],
])('restores a legacy pending camp and records the late %s only once', (action, choice) => {
  const run = reload({ ...elite(), pending: true });
  const stop = expeditionBattles(run.seed, run)[2];
  expect(run.camps).toBeUndefined();
  const done = reload(chooseRunReward(run, 2, stop, choice));
  expect(done).toMatchObject({ index: 3, pending: false, camps: { 2: { when: 'late', action } } });
  expect(chooseRunReward(done, 2, stop, choice)).toBe(done);
});

it('advances on victory or reload if the elite has no relic left, but waits for earned growth', () => {
  const run = chooseEarlyCamp({ ...elite(), relics: Object.keys(RELICS) }, 2, { rest: true });
  const schedule = expeditionBattles(run.seed, run);
  expect(finishRunStop(run, 2, schedule, win)).toMatchObject({ index: 3, pending: false });
  expect(reload({ ...run, pending: true, relicPending: true, relicGrade: 'elite' }))
    .toMatchObject({ index: 3, pending: false, relicPending: false });
  const growth = reload({
    ...createRun('hero', 22, null, 'red-oath'), index: 5, pending: true, relics: Object.keys(RELICS),
    camps: { 5: { when: 'early', action: 'rest' } },
  });
  expect(growth.index).toBe(5);
  let current = growth;
  for (let i = 0; i < 4; i += 1) current = chooseRunTree(current, 5, runTreeOffers(current)[0].id);
  expect(current).toMatchObject({ index: 6, pending: false });
});

it('discards future, malformed and non-elite visits without losing valid history or the save', () => {
  const earlier = { when: 'late', action: 'upgrade' };
  const run = { ...elite(), index: 5 };
  for (const invalid of [null, { when: 'early', action: 'skip' }, { when: 'early', action: 'cheat' }, earlier]) {
    const loaded = reload({ ...run, camps: { 2: earlier, 3: earlier, 5: invalid, 8: earlier } });
    expect(loaded.camps).toEqual({ 2: earlier });
    expect(earlyCampPaths(loaded)).toContain('rest');
  }
});
