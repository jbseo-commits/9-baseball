import { it, expect } from 'vitest';
import { chooseAutoReward, createRun, signatureLoss, rewardOptions } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';

const run = {
  ...createRun('liv', 315, null, 'hinge-hook'), index: 7, pending: true,
  deck: ['hookBind', 'cut', 'cut', 'quickCut', 'assist', 'latchCenter', 'stance', 'precise', 'precise', 'precise', 'bindShaft'],
  tree: ['left-fork', 'left-form', 'left-tempo', 'left-relay', 'left-mastery'],
  relics: ['first-edge', 'fractured-bell', 'bandage', 'rage-reversal'],
  regions: ['BELL', 'GLASS', 'ROOT'], route: { 2:'BELL-E01', 4:'GLASS-N01', 5:'GLASS-E01', 7:'ROOT-N02', 8:'ROOT-E03' },
};
it('keeps the final hook when auto-drafting the row payoff on the actual eighth reward', () => {
  const stop = expeditionBattles(315, run)[7];
  expect(rewardOptions(run, stop)[0].kind).toBe('hingeRing');
  expect(chooseAutoReward(run, 7, stop).deck).toEqual([...run.deck, 'hingeRing']);
});
it('warns only on the last copy and recognises trained cards', () => {
  expect(signatureLoss(run, run.deck.slice(1))).toMatchObject({ name:'갈고리 고정', mastery:'굳은 축의 매듭' });
  expect(signatureLoss(run, [...run.deck.slice(1), 'hookBind+'])).toBeNull();
  expect(signatureLoss({ ...run, deck:run.deck.slice(1) }, run.deck.slice(2))).toBeNull();
});
