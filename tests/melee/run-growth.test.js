import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  campAdvice, fightsUntilCamp,
  RELICS, chooseRunRelic, chooseRunReward, upgradedEntry, createRun, failRun, finishRunStop, readDeckMeta, readDeckRun, recordActCleared, relicOptions,
  rewardOptions, rewardPaths, rewardStopKind, runBattleMods, stopSpoils, saveDeckMeta, saveDeckRun, unlockedFor,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { RUN_TUNING, analysePlan, commitTurn, createBattle, emptyPlan, forecastDamage, landedDamage } from '../../src/melee/engine/index.js';
import relicIcons from '../../assets/melee/relics/icons.json';

// 가안 (2026-12-06 작가 피드백 "성장동기와 보상이 부족하고 카드가 넉넉해 위기감이 덜하다"): a deck expedition carries
// its damage, wears down when the deck runs out, presses harder each act, and grows by one choice after each fight.

const schedule = expeditionBattles(11);
const won = (hp) => ({ player: { hp }, log: [] });
const eliteAt = schedule.findIndex((stop) => ENEMIES[stop.enemy]?.tier === 'elite');
const campAt = schedule.findIndex((stop, i) => schedule[i + 1]?.endOfAct);
const storage = () => {
  const data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) });
};

describe('run growth and pressure (가안)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('carries the damage between fights and heals fully only at an act end; the hero run keeps its +30', () => {
    const run = createRun('sera', 11);
    expect(finishRunStop(run, 0, schedule, won(41)).hp).toBe(41);
    const actEnd = schedule.findIndex((stop) => stop.endOfAct);
    expect(finishRunStop({ ...run, index: actEnd }, actEnd, schedule, won(12)).hp).toBe(100);
    expect(finishRunStop({ ...run, relics: ['bandage'] }, 0, schedule, won(41)).hp).toBe(49);
    expect(finishRunStop(createRun('hero', 11), 0, schedule, won(41)).hp).toBe(71);
  });

  it('gives a card after an ordinary fight, and one of 휴식·단련·덜어내기 only at the camp before an act boss', () => {
    const pending = finishRunStop(createRun('ines', 11), 0, schedule, won(50));
    expect(rewardPaths(pending, schedule[0])).toEqual(['card']);
    expect(chooseRunReward(pending, 0, schedule[0], { upgrade: 0 })).toBe(pending);
    expect(chooseRunReward(pending, 0, schedule[0], { rest: true })).toBe(pending);
    // the camp is the fight just before each act boss: always an elite, so its relic comes first
    const won50 = finishRunStop({ ...createRun('ines', 11), index: campAt }, campAt, schedule, won(50));
    const camp = chooseRunRelic(won50, campAt, relicOptions(won50)[0].id);
    expect(rewardPaths(camp, schedule[campAt])).toEqual(['rest', 'upgrade', 'remove']);
    const upgraded = chooseRunReward(camp, campAt, schedule[campAt], { upgrade: 0 });
    expect(upgraded.deck[0]).toBe(upgradedEntry(camp, 0));
    expect(upgraded.deck[0]).toMatch(new RegExp(`^${camp.deck[0]}\\+\\d?$`));
    expect(upgraded).toMatchObject({ index: campAt + 1, pending: false, hp: 50 });
    const removed = chooseRunReward(camp, campAt, schedule[campAt], { remove: 3 });
    expect(removed.deck).toHaveLength(camp.deck.length - 1);
    expect(chooseRunReward(camp, campAt, schedule[campAt], { rest: true }).hp).toBe(50 + RUN_TUNING.restHeal);
    expect(chooseRunReward({ ...camp, hp: 95 }, campAt, schedule[campAt], { rest: true }).hp).toBe(100);
    expect(chooseRunReward(upgraded, campAt, schedule[campAt], { rest: true })).toBe(upgraded); // settled once
    const thin = { ...camp, deck: camp.deck.slice(0, RUN_TUNING.minDeck) };
    expect(rewardPaths(thin, schedule[campAt])).not.toContain('remove');
    expect(chooseRunReward(thin, campAt, schedule[campAt], { remove: 0 })).toBe(thin);
    expect(chooseRunReward(camp, campAt, schedule[campAt], { kind: rewardOptions(pending, schedule[0])[0]?.kind })).toBe(camp);
  });

  it('pays relics only for elites and bosses, and says what a stop pays before the road is picked', () => {
    const normal = schedule.findIndex(({ enemy }) => ENEMIES[enemy]?.tier === 'normal');
    expect(finishRunStop({ ...createRun('sera', 11), index: normal }, normal, schedule, won(80)).relicPending).toBe(false);
    expect(stopSpoils(schedule, normal)).toBe(schedule[normal + 1]?.endOfAct ? '숨 고르기 (휴식·단련·덜어내기 중 하나)' : '카드 한 장');
    expect(stopSpoils(schedule, campAt)).toBe('유물 + 숨 고르기 (휴식·단련·덜어내기 중 하나)');
    const boss = schedule.findIndex((stop) => stop.endOfAct);
    expect(stopSpoils(schedule, boss)).toBe('보스 유물 + 카드 한 장');
  });

  it('gives a relic first after an elite, and the card choice only once it is taken', () => {
    const run = { ...createRun('sera', 11), index: eliteAt };
    const pending = finishRunStop(run, eliteAt, schedule, won(60));
    expect(pending.relicPending).toBe(true);
    expect(rewardPaths(pending, schedule[eliteAt])).toEqual([]);
    expect(chooseRunReward(pending, eliteAt, schedule[eliteAt], { rest: true })).toBe(pending);
    const offers = relicOptions(pending);
    expect(offers).toHaveLength(3);
    const taken = chooseRunRelic(pending, eliteAt, offers[1].id);
    expect(taken).toMatchObject({ relics: [offers[1].id], relicPending: false, pending: true });
    expect(chooseRunRelic(taken, eliteAt, offers[0].id)).toBe(taken);
    expect(rewardPaths(taken, schedule[eliteAt])).toContain('rest');
    expect(finishRunStop(createRun('sera', 11), 0, schedule, won(60)).relicPending).toBe(false);
  });

  it.each(['elite', 'boss'])('offers only %s-stop relics before the deck reward and persists the exact hand', (grade) => {
    storage();
    const index = schedule.findIndex(({ enemy }) => ENEMIES[enemy]?.tier === grade);
    const run = { ...createRun('sera', 11), index };
    const pending = finishRunStop(run, index, schedule, won(80));
    expect(pending.relicGrade).toBe(grade);
    const offers = relicOptions(pending);
    expect(offers).toHaveLength(3);
    const allowed = grade === 'elite' ? ['elite', 'normal'] : ['boss'];
    expect(offers.every((relic) => allowed.includes(relic.grade) && relicIcons[relic.id])).toBe(true);
    expect(chooseRunRelic(pending, index, Object.values(RELICS).find((relic) => !allowed.includes(relic.grade)).id)).toBe(pending);
    saveDeckRun(pending);
    expect(relicOptions(readDeckRun('sera'))).toEqual(offers);
    const taken = chooseRunRelic(pending, index, offers[0].id);
    expect(rewardPaths(taken, schedule[index])).toContain(rewardStopKind(taken, schedule[index]) === 'camp' ? 'rest' : 'card');
    expect(relicOptions(finishRunStop({ ...run, relics: taken.relics }, index, schedule, won(80)))).toHaveLength(grade === 'elite' ? 3 : 2);
    const whole = Object.values(RELICS).filter((relic) => allowed.includes(relic.grade)).map(({ id }) => id);
    expect(finishRunStop({ ...run, relics: whole }, index, schedule, won(80)).relicPending).toBe(false);
  });

  it('preserves a pending pre-grade offer and restricts the unlocked starting relic to common items', () => {
    storage();
    const run = { ...createRun('sera', 11), index: eliteAt, pending: true, relicPending: true, relics: ['bandage'] };
    saveDeckRun(run);
    const offers = relicOptions(readDeckRun('sera'));
    expect(offers).toHaveLength(3);
    expect(offers.some(({ id, grade }) => id === 'bandage' || grade === 'boss')).toBe(false);
    const { meta } = recordActCleared(readDeckMeta('sera'), 0, false);
    for (let seed = 1; seed < 10; seed++) expect(RELICS[createRun('sera', seed, meta).relics[0]].grade).toBe('normal');
  });

  it('matches ashplate chip damage to forecast and grants the crown only with two CONNECT links', () => {
    const deck = ['precise', 'assist', 'assist', ...Array(5).fill('assist')];
    const state = createBattle(5, { expeditionDeck: deck, fighter: 'ines', run: { relics: ['ashplate', 'thorn-knot'] } });
    const precise = Object.keys(state.cards).find((uid) => state.cards[uid].kind === 'precise');
    const [left, right] = Object.keys(state.cards).filter((uid) => state.cards[uid].kind === 'assist');
    state.hand = [precise, left, right];
    state.intent.shots = [{ weights: { 4: 1 }, zone: 4, red: 4 }];
    const guard = { ...emptyPlan(), covers: [{ source: left, zone: 4 }] };
    const forecast = forecastDamage(state, analysePlan(state, guard).shots[0]);
    const guarded = commitTurn(state, guard);
    expect(forecast).toBe(Math.ceil(landedDamage(state, true) * RUN_TUNING.ashplateGuardFactor));
    expect(guarded.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'hit', pierceGuard: true, playerDamage: forecast });
    const covers = [{ source: precise, zone: 4 }, { source: left, zone: 5 }, { source: right, zone: 2 }];
    const one = commitTurn(state, { ...emptyPlan(), covers: covers.slice(0, 2) });
    const two = commitTurn(state, { ...emptyPlan(), covers });
    expect(one.analysis).toMatchObject({ connect: 1, counterBonus: 0 });
    expect(two.analysis).toMatchObject({ connect: 2, counterBonus: RUN_TUNING.thornCounter });
    expect(one.state.enemy.hp - two.state.enemy.hp).toBe(RUN_TUNING.thornCounter);
  });

  it('plays a 단련 card with its upgrade: a cover parries +15%p on its cells', () => {
    const plain = createBattle(4, { expeditionDeck: ['assist', 'assist', 'assist', 'assist', 'assist', 'assist', 'assist', 'assist', 'assist', 'assist'], fighter: 'ines' });
    const plus = createBattle(4, { expeditionDeck: Array(10).fill('assist+'), fighter: 'ines' });
    const uid = plain.hand[0];
    expect(plus.cards[uid]).toMatchObject({ kind: 'assist', plus: true });
    const at = (s) => analysePlan(s, { ...emptyPlan(), covers: [{ source: uid, zone: 0 }] }).parryChance[0];
    expect(at(plus) - at(plain)).toBeCloseTo(0.15);
  });

  it('reshuffles an empty deck at a growing 지침 cost that never knocks the hero out', () => {
    let s = createBattle(9, { expeditionDeck: Array(8).fill('stance'), fighter: 'sera', run: { pressure: 0, relics: [] } });
    const tired = [];
    for (let i = 0; i < 8 && s.phase === 'plan'; i += 1) {
      const out = commitTurn(s, emptyPlan());
      tired.push(...out.events.filter((e) => e.type === 'fatigue').map((e) => e.damage));
      s = out.state;
    }
    expect(tired.slice(0, 2)).toEqual([RUN_TUNING.fatigue, RUN_TUNING.fatigue * 2]);
    const low = createBattle(9, { expeditionDeck: Array(8).fill('stance'), fighter: 'sera', playerHp: 2 });
    expect(low.player.hp).toBe(2);
  });

  it('presses harder each act: a landed hit does more, and act 2 enemies pierce on their 3rd turns', () => {
    const base = createBattle(5, { expeditionDeck: Array(10).fill('assist'), fighter: 'ines', run: { pressure: 0, relics: [] } });
    const act3 = createBattle(5, { expeditionDeck: Array(10).fill('assist'), fighter: 'ines', run: { pressure: 2, relics: ['padding'] } });
    expect(landedDamage(act3, false) - landedDamage(base, false)).toBe(2 * RUN_TUNING.pressureDamage - 1);
    expect(runBattleMods({ relics: ['knot'] }, schedule.at(-1))).toEqual({ pressure: 2, rage: RUN_TUNING.rageTurn[2], relics: ['knot'] });
  });

  it('keeps old saves without relics and accepts 단련 cards and a thinned deck', () => {
    storage();
    const run = { ...finishRunStop(createRun('sera', 11), 0, schedule, won(40)) };
    delete run.relics; delete run.relicPending;
    saveDeckRun(run);
    expect(readDeckRun('sera')).toMatchObject({ relics: [], relicPending: false, hp: 40 });
    saveDeckRun({ ...run, deck: [...run.deck.slice(0, 7), 'wide+'] });
    expect(readDeckRun('sera').deck.at(-1)).toBe('wide+');
    saveDeckRun({ ...run, deck: run.deck.slice(0, 7) });
    expect(readDeckRun('sera')).toBe(null);
  });

  it('adds precise once to a full legacy deck without erasing a reward or moving its technique', () => {
    storage();
    const deck = ['wide+', 'shieldRush+', ...Array(12).fill('assist')];
    const legacy = { ...createRun('sera', 11), version: 1, deck, technique: 1, hp: 43, index: 1,
      pending: true, relics: ['bandage'], recipes: [{ id: 'rush', action: 'shieldRush', covers: ['precise@4'], mods: [], name: '성벽' }] };
    saveDeckRun(legacy);
    const loaded = readDeckRun('sera');
    expect(loaded).toEqual({ ...legacy, version: 2, deck: [...deck, 'precise', 'precise'] });
    expect(runBattleMods(loaded, schedule[1]).techniqueIndex).toBe(1);
    saveDeckRun(loaded);
    expect(readDeckRun('sera')).toEqual(loaded);
    saveDeckRun({ ...loaded, deck }); // a player can choose to remove both copies
    expect(readDeckRun('sera').deck).toEqual(deck);
  });

  it('ends the expedition when the hero falls: the save is gone, and no relic step is offered once every relic is held', () => {
    storage();
    const run = { ...createRun('ines', 11), index: 4, hp: 9 };
    saveDeckRun(run);
    expect(readDeckRun('ines')).toMatchObject({ index: 4 });
    const failed = failRun(run, 4);
    expect(failed).toMatchObject({ failed: true, pending: false });
    expect(failRun(failed, 4)).toBe(failed);
    saveDeckRun(failed);
    expect(readDeckRun('ines')).toBe(null);
    const all = ['knot', 'bandage', 'flask', 'padding', 'whetstone', 'second-wind'];
    expect(finishRunStop({ ...createRun('sera', 11), index: eliteAt, relics: all }, eliteAt, schedule, won(50)).relicPending).toBe(false);
    saveDeckRun({ ...run, relicPending: true, pending: false });
    expect(readDeckRun('ines')).toBe(null);
  });

  it('opens the start relic after the first act boss and the 단련 start deck after the second', () => {
    storage();
    let meta = readDeckMeta('sera');
    expect(unlockedFor(meta)).toEqual([]);
    const first = recordActCleared(meta, 0, false);
    expect(first.opened.map((u) => u.id)).toEqual(['startRelic']);
    const second = recordActCleared(first.meta, 1, false);
    expect(second.opened.map((u) => u.id)).toEqual(['startUpgrade']);
    expect(recordActCleared(second.meta, 1, false).opened).toEqual([]);
    saveDeckMeta(recordActCleared(second.meta, 2, true).meta);
    meta = readDeckMeta('sera');
    expect(meta).toMatchObject({ acts: 3, clears: 1 });
    const run = createRun('sera', 11, meta);
    expect(run.relics).toHaveLength(1);
    expect(run.deck.filter((entry) => entry.endsWith('+'))).toHaveLength(1);
  });

  it('advises the camp choice from health and deck, counts fights to the camp, and names the journey end (가안)', () => {
    const run = { ...createRun('sera', 11), index: campAt, pending: true };
    expect(campAdvice({ ...run, hp: 50 }).path).toBe('rest');
    expect(campAdvice({ ...run, hp: 90 }).path).toBe('upgrade');
    expect(campAdvice({ ...run, hp: 50 }, ['upgrade', 'remove']).path).toBe('upgrade');
    expect(campAdvice({ ...run, hp: 90 }, ['rest', 'remove']).path).toBe('remove');
    expect(fightsUntilCamp(schedule, campAt)).toBe(1);
    expect(fightsUntilCamp(schedule, 0)).toBe(campAt + 1);
    expect(fightsUntilCamp(schedule, schedule.length - 1)).toBeNull();
    expect(stopSpoils(schedule, schedule.length - 1)).toBe('원정의 끝 — 첫 종 앞');
  });
});

