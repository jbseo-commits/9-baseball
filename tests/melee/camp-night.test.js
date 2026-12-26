// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { commitTurn, analysePlan } from '../../src/melee/engine/index.js';
import { createNightRange, followNight, learnAtNight, nightCards, nightDemo, nightRounds, nightWish } from '../../src/melee/campaign/camp-night.js';
import { campAtNight, campUsed, createRun, finishRunStop, openDeckCheckpoint, readDeckRun, rewardPaths, earlyCampPaths, chooseRunTree, chooseRunRelic, relicOptions, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { expeditionBattles, pickRegions } from '../../src/melee/campaign/expedition.js';
import { CARD_DEFS, deckEntryKind } from '../../src/melee/engine/content.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';

const both = ['hero', 'liv'];
const play = (fighter, scene, pick = nightDemo, timing) => {
  let state = createNightRange(fighter, scene);
  return nightRounds(scene).map((round, at) => {
    const plan = pick(state, scene, at), before = state;
    expect(analysePlan(state, plan).errors, `${fighter} ${round.id}`).toEqual([]);
    const outcome = followNight(commitTurn(state, plan, timing), scene, at);
    state = outcome.state;
    return { id: round.id, before, ...outcome };
  });
};

describe('풀려난 사수의 과녁', () => {
  it.each(both)('%s: 보여 주는 수는 배우려던 일을 정말로 겪게 한다', fighter => {
    for (const scene of ['range', 'break']) for (const timing of [undefined, { marks: [] }]) {
      expect(play(fighter, scene, nightDemo, timing).filter(r => !r.done).map(r => r.id)).toEqual([]);
    }
  });
  it.each(both)('%s: 한 발도 못 막아도 끝까지 이어진다', fighter => {
    const none = () => ({ covers: [], mods: [], move: false, finisher: false, followup: null });
    for (const scene of ['range', 'break']) for (const r of play(fighter, scene, none)) {
      expect(r.state.phase).toBe('plan');
      expect(r.state.player.hp).toBeGreaterThan(0);
      expect(r.state.enemy.hp).toBeGreaterThan(0);
    }
  });
  it('끊은 턴에는 첫 발만 온다', () => {
    for (const r of play('hero', 'break').slice(0, 3)) expect(r.events.filter(e => e.type === 'cancel')).toHaveLength(3);
  });
});

const start = (fighter, doctrine, seed = 7) => ({ ...createRun(fighter, seed, null, doctrine), regions: pickRegions(seed) });
const runs = both.flatMap(f => doctrinesFor(f).map(d => [f, d.id]));

describe('밤에 정한 것은 덤이 아니다', () => {
  it.each(runs)('%s %s: 배운 카드는 남는 기본 카드와 맞바꾼다', (fighter, doctrine) => {
    const run = start(fighter, doctrine);
    expect(nightCards(run)).toHaveLength(3);
    for (const kind of nightCards(run)) {
      const { run: next } = learnAtNight(run, kind);
      expect(next.deck).toHaveLength(run.deck.length);
      expect(next.deck).toContain(kind);
      const shields = deck => deck.filter(k => CARD_DEFS[deckEntryKind(k)].role === 'cover').length;
      expect(shields(next.deck)).toBe(shields(run.deck)); // 막는 카드는 한 장도 내주지 않는다
    }
  });
  it.each(both)('%s: 에고에서는 한 장에 손을 뻗고, 고른 결과가 신뢰를 움직인다', fighter => {
    const run = { ...start(fighter, doctrinesFor(fighter)[0].id), trust: .2 }, wish = nightWish(run);
    const other = nightCards(run).find(k => k !== wish.kind);
    expect(learnAtNight(run, wish.kind, wish)).toMatchObject({ reply: 'granted', run: { trust: .3 } });
    const denied = learnAtNight(run, other, wish);
    expect(denied.reply).toBe('denied');
    expect(denied.run).toMatchObject({ trust: .13, wish: other });
  });

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  const settle = run => { // 성장과 유물까지 마친다
    while (runTreeOffers(run).length) run = chooseRunTree(run, run.index, runTreeOffers(run)[0].id, 0);
    while (run.relicPending) run = chooseRunRelic(run, run.index, relicOptions(run)[0].id);
    return run;
  };
  const won = { phase: 'won', player: { hp: 60, maxHp: 100 }, log: [], stats: {} };
  const reload = run => { saveDeckRun(run, openDeckCheckpoint(run.fighter)); return readDeckRun(run.fighter); };

  it.each(runs)('%s %s: 단련하면 1막의 야영이 닫히고, 새로고침해도 되살아나지 않는다', (fighter, doctrine) => {
    const run = start(fighter, doctrine), at = run.deck.indexOf('cut');
    const night = reload(campAtNight(run, { upgrade: at }));
    expect(night.deck[at]).toMatch(/^cut\+/);
    expect(night.night).toBe('upgrade');
    const schedule = expeditionBattles(night.seed, night), elite = schedule.findIndex((_, i) => campUsed(night, i));
    expect(schedule[elite + 1].endOfAct).toBe(true);
    const there = settle(reload({ ...night, index: elite }));
    expect(earlyCampPaths(there)).toEqual([]);
    const after = settle(reload(finishRunStop(there, elite, schedule, won)));
    expect(rewardPaths(after, schedule[elite])).toEqual([]);
    expect(after).toMatchObject({ index: elite + 1, pending: false });
  });
  it.each(runs)('%s %s: 그냥 자면 야영이 남는다', (fighter, doctrine) => {
    const run = start(fighter, doctrine), night = reload(campAtNight(run, { rest: true }));
    expect(night.night).toBe('rest');
    expect(night.camps).toBeUndefined();
    expect(night.deck).toEqual(run.deck);
    expect(earlyCampPaths(settle({ ...night, index: 2, hp: 50 }))).toContain('rest');
  });
  it('밤을 보내지 않은 저장이 앞날의 야영을 미리 썼다고 우기면 버린다', () => {
    const run = start('hero', 'red-oath');
    expect(reload({ ...run, camps: { 2: { when: 'early', action: 'upgrade' } } }).camps).toBeUndefined();
    expect(reload({ ...run, night: 'dance' }).night).toBeUndefined();
  });
  it('하룻밤에 한 번만 고른다', () => {
    const once = campAtNight(start('hero', 'red-oath'), { rest: true });
    expect(campAtNight(once, { upgrade: 0 })).toBe(once);
  });
});
