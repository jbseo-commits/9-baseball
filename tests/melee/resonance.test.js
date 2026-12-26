import { expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { placeOrder, previewFlights } from '../../src/melee/stage/body-marks.js';
import { entryTiming, actionStyle } from '../../src/melee/stage/card-flow.js';
import { analysePlan, createBattle, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { expeditionBattles, routeSlot, routeLayer } from '../../src/melee/campaign/expedition.js';
import { createRun, runBattleMods } from '../../src/melee/campaign/deck-run.js';
import { riverBond } from '../../src/melee/campaign/bonds.js';
import { journeyEnding } from '../../src/melee/campaign/journey.js';

const clues = { 4: 'KILN-N02', 5: 'KILN-E03' };
const route = { ...clues, 7: 'ASH-N03' };

it('can inspect the ninth shot, even if it hits the same covered socket as the first', () => {
  const shots = [1, 2, 5, 6, 7, 3, 4, 8, 1].map(z => ({ weights: { [z]: 1 } }));
  const plan = { covered: [1], changedZone: 1, aimOrder: 8 };
  const flights = previewFlights({ shots }, plan);
  expect(flights.map(f => f.shotIndex)).toEqual([8, 1, 2]);
  expect(flights[0].answered).toBe(true);
  expect(previewFlights({ shots }, { covered: [1] }).map(f => f.shotIndex)).toEqual([1, 2, 3]);
});

it('keeps the whole repeated-shot digit plate clear of neighbouring shot numbers', () => {
  const points = Array.from({ length: 9 }, (_, i) => ({ x: 80 + i % 3 * 18, y: 52 + Math.floor(i / 3) * 15 }));
  const plates = [];
  for (const [i, shots] of [[0, [1]], [1, [2]], [3, [3, 4]], [4, [5]], [5, [6]], [7, [7, 8]], [8, [9]]]) {
    const next = placeOrder(points, plates, i, 4, 4, shots, 1.5, 0);
    for (const [a, b, digits] of plates) {
      expect(Math.abs(next[1] - b) >= 13.5 || next[0] >= a + 1.5 * (6 * digits.length + 1)
        || a >= next[0] + 1.5 * (6 * shots.length + 1)).toBe(true);
    }
    plates.push(next);
  }
});

it('redistributes time between the seven drawings, keeping strike and damage time unchanged', () => {
  const frames = Array.from({ length: 7 }, (_, i) => ({ pose: String(i), seconds: .06 }));
  const times = new Set();
  for (const style of [{}, { precise: true }, { linked: true }, { heavy: true }]) {
    const move = { ordered: true, modifiers: [], transfer: 2, direction: 1, ...style };
    const result = entryTiming(frames, move);
    expect(result.map(f => f.pose)).toEqual(frames.map(f => f.pose));
    expect(result.reduce((n, f) => n + f.seconds, 0)).toBeCloseTo(.42, 8);
    expect(result.every(f => f.seconds >= .034)).toBe(true);
    times.add(result.map(f => f.seconds).join('/'));
  }
  expect(times.size).toBe(4);
  expect(actionStyle({ precise: true, linked: true })).toBe('finish');
  expect(entryTiming(frames, null)).toBe(frames);
});

it('carries a resolved catch through every capstone without adding hits or changing damage time', () => {
  let count = 0;
  for (const fighter of ['hero', 'liv', 'sera', 'karna', 'ines']) {
    const art = battleArt(FIGHTER_ART[fighter]);
    const opts = { doctrineArt: true, liveDefense: art.liveDefense, masteryMotion: art.masteryMotion };
    for (const [key, motion] of Object.entries(art.masteryMotion)) {
      if (!motion.entry) continue;
      count++;
      const [kind, mode] = key.split('-');
      const cover = { center: 4, order: 0, cells: [4], kind: 'assist', shape: 'point' };
      const volley = { type: 'volley', distance: 'far', shots: 1, defense: { fighter, cards: [cover], links: [] } };
      const shot = { type: 'shot', index: 0, zone: 4, kind: 'guard', playerDamage: 0, enemyDamage: 0, playerHp: 80, enemyHp: 60 };
      const skill = { type: 'followup', kind, playerHp: 80, enemyHp: 50, enemyDamage: 10, mastery: { name: key, mode } };
      const events = [volley, shot, skill];
      const played = compileTurn(events, opts).cues;
      const impact = played.find(c => c.flourish);
      expect(impact.chain.style).toBe('draw');
      expect(played.filter(c => c.type === 'hp' && c.enemy === 50).map(c => c.t)).toEqual([impact.t]);
      expect(compileTurn(events, { ...opts, reducedMotion: true }).cues.some(c => c.chain)).toBe(false);
    }
  }
  expect(count).toBe(20);
});

it('requires both conscious choices and keeps old paths and seeds stable', () => {
  const schedule = route => expeditionBattles(53, { route });
  for (const missing of [undefined, { 4: clues[4] }, { 5: clues[5] }, { 7: route[7] }]) {
    expect(routeSlot(schedule(missing), 7)).toEqual(['ASH-N01', 'ASH-N02']);
  }
  expect(routeLayer(schedule(clues), 7)).toEqual(['ASH-N01', 'ASH-N02', 'ASH-N03']);
  expect(routeSlot(schedule(route), 8)).toHaveLength(3);
  expect(routeSlot(schedule({ ...route, 7: 'ASH-N01' }), 8)).toEqual(['ASH-E01', 'ASH-E02']);
  expect(schedule(route).map(s => s.seed)).toEqual(schedule().map(s => s.seed));
});

it.each([
  ['hero', ['precise'], [4], 'preciseBonus', 4],
  ['liv', ['assist', 'assist'], [1, 4], 'counterBonus', 3],
  ['ines', ['assist', 'assist'], [3, 4], 'counterBonus', 4],
  ['karna', ['assist', 'heavy'], [4], 'counterBonus', 5],
  ['sera', ['wide'], [4], 'row', .08],
])('%s earns a distinct relic effect on the new road, with full blade and foot registrations', (fighter, deck, zones, bonus, amount) => {
  const run = { ...createRun(fighter, 53), deck, index: 7, route, relics: ['ashplate'] };
  const stop = expeditionBattles(53, run)[7];
  const mods = runBattleMods(run, stop);
  expect(riverBond({ ...run, index: 6 })).toBeNull();
  expect(mods.vow).toBe(riverBond(run).name);
  expect(journeyEnding(3, fighter, riverBond(run)).lines).toContain(riverBond(run).returnLine);
  const plan = { ...emptyPlan(), covers: zones.map((zone, i) => ({ zone, source: 'c' + (i + 1) })),
    mods: fighter === 'karna' ? ['c2'] : [] };
  const read = vow => analysePlan(createBattle(9, { fighter, run: { ...mods, vow }, expeditionDeck: deck }), plan);
  const old = read(null), next = read(mods.vow);
  expect(next.valid).toBe(true);
  if (bonus === 'row') expect(next.parryChance[3] - old.parryChance[3]).toBeCloseTo(amount);
  else expect(next[bonus] - old[bonus]).toBe(amount);
  const art = battleArt(FIGHTER_ART[fighter]);
  const ordinary = Object.entries(art.posesByName).filter(([pose]) => pose.startsWith('hero-technique-'));
  expect(ordinary.length).toBeGreaterThan(0);
  for (const [, m] of ordinary) {
    expect(m.sole).toHaveLength(2);
    expect(m.edges.length).toBeGreaterThan(0);
    expect(m.followLunge).toBe(true);
  }
});

it('the last boss reacts to a committed defense without repeating a spent special', async () => {
  const { encounter } = await loadEncounter('ASH-B01', 'grave');
  for (const kind of ['assist', 'precise']) {
    const state = createBattle(74, { encounter, expeditionDeck: [kind, 'assist', 'wide'],
      run: { vow: '종줄의 검사', pressure: 2 } });
    const { state: next } = commitTurn(state, { ...emptyPlan(), covers: [{ zone: 4, source: 'c1' }] });
    const rule = kind === 'assist' ? 'precise' : 'evade';
    // 등불 넷이 켜진 턴의 큰 공격은 방금 막은 방식의 반대를 묻는다
    const lit = { ...next, enemy: { ...next.enemy, rule: { l: 4 } } }, special = encounterIntent(lit);
    expect(special.adapted).toBe(true);
    expect(special.special.rule).toBe(rule);
    const plain = encounterIntent({ ...lit, enemy: { ...lit.enemy, answer: null } });
    expect(plain.special).toBeTruthy();
    expect(plain.adapted).toBeUndefined();
  }
});
