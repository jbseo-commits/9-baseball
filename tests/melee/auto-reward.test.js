import { describe, expect, it } from 'vitest';
import {
  chooseAutoReward, chooseRunRelic, chooseRunReward, createRun, finishRunStop, relicOptions,
  rewardOptions, rewardPaths, upgradedEntry,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { RUN_TUNING } from '../../src/melee/engine/content.js';

const stops = expeditionBattles(11);
const camps = stops.flatMap((_, i) => stops[i + 1]?.endOfAct ? [i] : []);

describe('autoplay expedition rewards', () => {
  it.each(['sera', 'ines'])('uses only the visible camp recommendation after each relic for %s', fighter => {
    for (const index of camps) {
      const stop = stops[index];
      const pending = finishRunStop({ ...createRun(fighter, 11), index }, index, stops, { player: { hp: 65 } });
      expect(chooseAutoReward(pending, index, stop)).toBe(pending);
      const camp = chooseRunRelic(pending, index, relicOptions(pending)[0].id);
      expect(rewardOptions(camp, stop).length).toBeGreaterThan(0);
      expect(rewardPaths(camp, stop)).not.toContain('card');
      const rest = chooseAutoReward(camp, index, stop);
      expect(rest).toMatchObject({ hp: 95, index: index + 1, pending: false, deck: camp.deck });
      expect(chooseAutoReward(rest, index, stop)).toBe(rest);
      const healthy = { ...camp, hp: 66 };
      const trained = chooseAutoReward(healthy, index, stop);
      expect(trained.deck).toEqual([upgradedEntry(healthy, 0), ...healthy.deck.slice(1)]);
      expect(trained.hp).toBe(66);
    }
  });

  it('rejects hidden current draft cards and loans without breaking an older elite swap', () => {
    const run = { ...createRun('hero', 12, null, 'red-oath'), index: 2, pending: true,
      tree: ['left-fork', 'left-form'], hp: 47 };
    const stop = expeditionBattles(run.seed, run)[run.index];
    const [card] = rewardOptions(run, stop);
    expect(chooseRunReward(run, 2, stop, card)).toBe(run);
    expect(chooseRunReward(run, 2, stop, { field: true })).toBe(run);
    expect(chooseAutoReward(run, 2, stop)).toMatchObject({ hp: 77, pending: false, deck: run.deck });
    const old = { ...run, draft: 2 };
    const offer = rewardOptions(old, stop).find(item => item.entry);
    expect(chooseRunReward(old, 2, stop, { kind: offer.kind, replace: 0 }).deck[0]).toBe(offer.entry);
  });

  it('keeps the equipped card when thinning and skips a full-health camp with no legal work', () => {
    const run = { ...createRun('sera', 11), index: camps[0], pending: true, technique: 0,
      deck: ['shieldRush+', ...Array(RUN_TUNING.minDeck).fill('wide+')] };
    const stop = stops[run.index];
    expect(rewardPaths(run, stop)).toEqual(['remove']);
    const next = chooseAutoReward(run, run.index, stop);
    expect(next.deck).toEqual(run.deck.slice(0, -1));
    expect(next.technique).toBe(0);
    const thin = { ...run, deck: next.deck };
    expect(rewardPaths(thin, stop)).toEqual([]);
    expect(chooseAutoReward(thin, run.index, stop)).toMatchObject({
      index: run.index + 1, pending: false, deck: thin.deck,
    });
  });

  it('still takes the first allowed card at the gate and ignores a stale claim', () => {
    const run = { ...createRun('sera', 11), pending: true };
    const [first] = rewardOptions(run, stops[0]);
    expect(chooseAutoReward(run, 0, stops[0]).deck).toEqual([...run.deck, first.kind]);
    expect(chooseAutoReward(run, 1, stops[0])).toBe(run);
  });
});
