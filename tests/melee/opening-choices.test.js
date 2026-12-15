// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { chooseRunReward, chooseRunTree, createRun, finishRunStop, runBattleMods } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { emptyPlan, FIGHTERS, analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';

import { openingOptions, chooseOpening, trySignature } from '../../src/melee/campaign/first-exchange.js';
import { carryPreview, normalOdds, placementChange } from '../../src/melee/ui/placement.js';

const variants = FIGHTERS.flatMap(({ id }) => doctrinesFor(id).map((option) => [id, option]));
const win = { player: { hp: 79 }, log: [] };

describe('first exchange', () => {
  it('offers an editable legal signature for both forks of every doctrine, across seeds', async () => {
    const triggered = new Set();
    for (const [fighter, option] of variants) for (const fork of ['left-fork', 'right-fork']) for (const seed of [1, 4, 8, 21]) {
      const run = createRun(fighter, seed, null, option.id);
      const stops = expeditionBattles(seed, run);
      const pending = finishRunStop(run, 0, stops, win);
      const tree = chooseRunTree(pending, 0, fork);
      const next = chooseRunReward(tree, 0, stops[0], { kind: option.technique });
      const stop = stops[1];
      const raw = await loadEncounter(stop.enemy, stop.region.backdrop);
      const [challenge] = openingOptions(1, stop.enemy, option.technique);
      const { encounter } = chooseOpening(raw, challenge);
      expect(chooseOpening(raw)).toBe(raw);
      expect(raw.encounter.openingMove).toBeUndefined();
      const battle = createBattle(stop.seed, { fighter, encounter, startDistance: stop.distance,
        expeditionDeck: next.deck, run: runBattleMods(next, stop) });
      const before = JSON.stringify(battle);
      const pick = trySignature(battle);
      expect(pick?.hurt, [option.technique, seed, fork].join(' ')).toBe(0);
      const a = analysePlan(battle, pick.plan);
      expect(a.valid && a.followup.possible).toBe(true);
      expect(JSON.stringify(battle)).toBe(before);
      const result = commitTurn(battle, pick.plan);
      if (result.events.some(c => c.type === 'followup')) triggered.add(option.technique);
    }
    expect(triggered.size).toBe(10);
  }, 30000);

  it('offers different public first targets without editing the default boss', async () => {
    const assets = await loadEncounter('BELL-B01', 'gate');
    const a = openingOptions(3, 'BELL-B01');
    const fights = a.map(o => createBattle(7, { encounter: chooseOpening(assets, o).encounter }));
    expect(fights.map(b => b.intent.shots.map(s => s.zone))).toEqual([[0, 2], [1, 7], [4, 5]]);
    expect(fights[1].intent.shots[1].red).toBe(7);
    expect(assets.encounter.moves[1].name).toBe('맞종');
    expect(fights[2].encounter.moves[1].name).toBe('맞종');
    expect(fights[2].intent.patternId).not.toBe(fights[0].intent.patternId);
    expect(openingOptions(1, 'BELL-N01', 'hookReap', ['whetstone'])[0].hp).toBe(40);
  });

  it('exposes the actual hinge row, spent ward, exact parry, and cancelled shots', () => {
    const b = createBattle(42, { fighter: 'liv' });
    b.intent = { shots: [7, 7].map(red => ({ zone: red, weights: { 7: 1 }, red })) };
    b.pilot = { conceptMarks: { 'hinge-hook': 4 }, relics: [], techWard: 2 };
    b.cards[b.hand[0]].kind = 'hingeRing';
    const source = b.hand[0];
    const cover = zone => ({ ...emptyPlan(), covers: [{ zone, source }] });
    const x = analysePlan(b, cover(4)), y = analysePlan(b, cover(7));
    expect(placementChange(b, x, y, source).text).toContain('걸쇠 적용');
    expect(y.shots.map(o => o.conceptPierce)).toEqual([5, undefined]);
    expect(carryPreview(b, cover(7), y).hinge).toContain('복부');
    expect(normalOdds(b, y)).toEqual([]);
    const ground = { ...b, intent: { shots: [{ zone: 7, ground: true, weights: { 7: 1 } }] } };
    delete ground.pilot.conceptMarks;
    const before = analysePlan(ground, emptyPlan());
    expect(placementChange(ground, before, analysePlan(ground, cover(7)), source).text).toContain('회피');
    expect(placementChange(b, y, { ...y, liveCount: 1 }).text).toContain('2타 복부 · 차단');
    expect(placementChange(b, y, { ...x, valid: false, errors: ['기력 부족'] }).text).toBe('기력 부족');
  });
});
