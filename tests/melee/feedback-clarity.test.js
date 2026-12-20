import { describe, expect, it } from 'vitest';
import { planUses, useLine } from '../../src/melee/ui/use-feedback.js';
import { firstPreciseLesson, PRECISE_POINTS, gateGuidance } from '../../src/melee/ui/GateGuide.jsx';
import { analysePlan, emptyPlan } from '../../src/melee/engine/index.js';
import { recommendZone } from '../../src/melee/engine/suggest.js';
import { createGatePractice, gateLessons } from '../../src/melee/campaign/gate-prologue.js';
import { STORY_START, advanceStory, storyScene } from '../../src/melee/campaign/gate-story.js';

const plan = (over = {}) => ({ covers: [], mods: [], move: false, finisher: false, ...over });
const defs = {
  a: { name: '넓은 가드', text: '가로 한 줄 3부위 방어' },
  p: { name: '정밀 받기', text: '한 부위 패링 확정', precise: true },
  s: { name: '자세 잡기', text: '정밀 패링 반격 +6' },
  advance: { name: '돌파', text: '거리를 좁힌다' },
};
const describeUse = (id) => defs[id] ?? null;

describe('a card says what it did', () => {
  it('a placed guard pins to its zone with the cells it blocks and its parry odds', () => {
    const analysis = { covers: [{ source: 'a', cells: [0, 1, 2] }], parryChance: { 1: 0.35 } };
    const [use] = planUses(plan(), plan({ covers: [{ source: 'a', zone: 1 }] }), describeUse, analysis);
    expect(use).toMatchObject({ source: 'a', zone: 1, zones: ['왼어깨', '머리', '오른어깨'] });
    expect(useLine(use)).toBe('3부위 방어 · 중심 패링 35%');
    expect(useLine({ ...use, chance: 1, pierce: true })).toBe('3부위 · 관통 피해 감소');
  });

  it('a precise parry reads as certain, a mod and a basic action pop over the hero', () => {
    const next = plan({ covers: [{ source: 'p', zone: 4 }], mods: ['s'], move: true });
    const uses = planUses(plan(), next, describeUse, { covers: [{ source: 'p', cells: [4] }], parryChance: { 4: 0.2 } });
    expect(useLine(uses[0])).toBe('가슴 방어 · 패링 확정');
    expect(uses.slice(1).map((u) => [u.source, u.zone, useLine(u)])).toEqual([['s', null, '정밀 패링 반격 +6'], ['advance', null, '거리를 좁힌다']]);
  });

  it('only additions and moves speak; an unchanged or removed card says nothing', () => {
    const placed = plan({ covers: [{ source: 'a', zone: 1 }], mods: ['s'] });
    expect(planUses(placed, placed, describeUse, {})).toEqual([]);
    expect(planUses(placed, plan(), describeUse, {})).toEqual([]);
    expect(planUses(placed, plan({ covers: [{ source: 'a', zone: 7 }], mods: ['s'] }), describeUse, {})).toHaveLength(1);
  });
});

describe('the tutorial explains the precise parry where it first hands it over', () => {
  it.each(['hero', 'karna', 'sera', 'ines', 'liv'])('%s gets the explanation on a lesson that holds 정밀 받기', (fighter) => {
    const index = firstPreciseLesson(fighter);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(gateLessons(fighter)[index].hand).toContain('precise');
  });
  it('covers certainty, piercing shots and why it moves the fight forward', () => {
    const text = PRECISE_POINTS.map((p) => p.join(' ')).join(' ');
    for (const word of ['확률', '반드시', '관통', '돌파', '일섬']) expect(text).toContain(word);
  });
});

describe('the opening says plainly what the hero is after', () => {
  const walk = ['breathe', 'take', 'door', 'knock', 'latch'];
  it('the hero states the goal before the first fight and no reply misreads the rope', () => {
    let state = STORY_START;
    const lines = [];
    for (const step of walk) { lines.push(...storyScene(state, 'hero').lines.map(([, t]) => t)); state = advanceStory(state, step, 'hero'); }
    lines.push(...storyScene(state, 'hero').lines.map(([, t]) => t));
    const all = lines.join(' ');
    expect(all).not.toContain('위쪽 줄부터 붙잡으면');
    expect(all).toContain('사수 옆까지만 가면 돼');
    expect(all).toContain('멀리서 쏘고');
  });
});

describe('the guide follows the real placement', () => {
  it.each([['hero', 'wide', 3], ['liv', 'shaftGuard', 5]])('passes from a %s card tap to confirmation without a second tap', (fighter, kind, cells) => {
    const battle = createGatePractice(0, fighter);
    const source = battle.hand[0];
    const plan = emptyPlan();
    const guide = () => gateGuidance(0, fighter, analysePlan(battle, plan), source);
    expect(guide().focus).toBe(kind);
    plan.covers.push({ source, zone: recommendZone(battle, plan, source) });
    expect(guide()).toMatchObject({ ready: true, cue: expect.stringContaining(cells + '칸') });
    plan.covers[0].zone = 8;
    expect(guide()).toMatchObject({ adjust: true, text: expect.stringContaining('옮기세요') });
  });

  it.each(['hero', 'liv'])('replaces the long %s volley cue when both targets are linked', fighter => {
    const battle = createGatePractice(2, fighter);
    const plan = emptyPlan();
    for (const source of battle.hand) plan.covers.push({ source, zone: recommendZone(battle, plan, source) });
    const { ready, cue, text } = gateGuidance(2, fighter, analysePlan(battle, { ...plan, move: true }));
    expect(ready).toBe(true);
    expect(cue).toContain('두 칸 연결');
    expect(text).toBe('돌파 100% → 결정');
  });

  it('guides either precise contact in the final sweep without ordering an unnecessary move', () => {
    const battle = createGatePractice(3, 'liv');
    const [source, shaft] = battle.hand;
    const plan = { ...emptyPlan(), covers: [{ source: shaft, zone: 4 }] };
    plan.covers.push({ source, zone: recommendZone(battle, plan, source) });
    const guide = () => gateGuidance(3, 'liv', analysePlan(battle, plan), source);
    expect(plan.covers[1].zone).toBe(7);
    expect(guide().focus).toBe('hookReap');
    plan.covers[1].zone = 1;
    expect(guide()).toMatchObject({ adjust: true, text: expect.stringContaining('가슴이나 복부') });
    plan.covers[1].zone = 4;
    expect(guide().focus).toBe('hookReap');
    plan.followup = battle.hand[2];
    expect(guide().ready).toBe(true);
    plan.covers.pop();
    expect(guide()).toMatchObject({ ready: true, cue: expect.stringContaining('정밀 받기를 보태면') });
  });
});
