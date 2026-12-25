// @vitest-environment happy-dom
import { beforeAll, beforeEach, expect, it } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { rememberFilm, watchedFilm } from '../../src/melee/art/cinema.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const arts = {};
beforeAll(async () => { for (const id of ['hero', 'liv']) arts[id] = (await loadFlow(castArt(id))).art; });
beforeEach(() => localStorage.clear());
const hit = enemyHp => [{ type: 'shot', index: 0, zone: 4, kind: 'parry', precise: true, finisher: true, playerDamage: 0, enemyDamage: 40, playerHp: 80, enemyHp }];
const run = (events, extra) => compileTurn(events, { overlap: true, doctrineArt: true, cutChain: 'hero', cutFighter: 'hero', ...extra }).cues;

it('thrusts with a thorn at ordinary enemies and the moon or the chain at a boss, on the sent films', () => {
  expect(arts.hero.finishers.map(f => f.name)).toEqual(['lance', 'eclipse']);
  expect(arts.liv.finishers.map(f => f.name)).toEqual(['petal', 'anchor']);
  for (const a of Object.values(arts)) for (const f of a.finishers) for (const whole of [true, false]) {
    const cues = run(hit(30), { finisherFilm: { ...f, whole }, finisherCutIn: true });
    const [wind, cut] = cues.filter(c => c.reel === `finisher-${f.name}`);
    expect(cut.t - wind.t).toBeCloseTo(whole ? f.full : .48, 2); // 처음은 전부, 다음부터 짧게
    expect(f.full).toBeGreaterThan(1.8);
    expect(cut.t).toBeLessThan(cues.find(c => c.type === 'number' && c.tone === 'finisher').t);
    for (const c of [wind, cut]) expect(a.clip(reelPose(a, c)).row).toBe('flow');
    expect(cues.some(c => c.type === 'finisherCutIn' || c.fx === 'finisherCut' || c.fx === 'finisherBurst')).toBe(false); // 겹쳐 덮지 않는다
    expect(cues.some(c => c.fx === 'moonRise')).toBe(!!f.moon);
  }
});

it('does not repeat the long gathering after the bell or the full-screen film, nor with reduced motion', () => {
  const f = { ...arts.hero.finishers[0], whole: true };
  const wait = extra => { const [a, b] = run(hit(extra.hp ?? 30), { finisherFilm: f, ...extra }).filter(c => c.reel === 'finisher-lance'); return b.t - a.t; };
  expect(wait({ bellCut: true })).toBeCloseTo(.48, 2);
  expect(wait({ cinema: true, hp: 0 })).toBeCloseTo(.48, 2);
  expect(run(hit(30), { finisherFilm: f, reducedMotion: true }).some(c => c.reel?.startsWith('finisher-'))).toBe(false);
  expect(watchedFilm('strike-hero-lance')).toBe(false);
  rememberFilm('strike-hero-lance');
  expect(watchedFilm('strike-hero-lance')).toBe(true);
});

it('ends three cuts, or a killing cut, with a great spin whose blow still lands once', () => {
  const strike = (kinds, enemyHp) => [{ type: 'strike', name: '', kinds, enemyDamage: 30, playerHp: 80, enemyHp, heavy: true }];
  for (const [who, a] of Object.entries(arts)) {
    expect(a.spins).toHaveLength(2);
    for (const spin of a.spins) {
      const cues = (kinds, hp, s = spin) => run(strike(kinds, hp), { cutChain: who, cutFighter: who, spin: s, drawnCuts: a.drawnCuts });
      const three = cues(['quickCut', 'woundCut', 'edgeBurst'], 40), poses = three.filter(c => c.reel === spin.name);
      expect(poses.map(c => c.beat)).toEqual(['wind', 'cut']);
      expect(poses[1].t - poses[0].t).toBeGreaterThan(.7); // 도는 과정이 보인다
      expect(three.filter(c => c.type === 'hp')).toHaveLength(1);
      expect(three.find(c => c.type === 'hp').t).toBeCloseTo(poses[1].t, 2);
      expect(three.some(c => c.reel === 'chainSlam')).toBe(false);
      expect(cues(['quickCut'], 0).some(c => c.reel === spin.name)).toBe(true);
      expect(cues(['quickCut', 'woundCut'], 40).some(c => c.reel === spin.name)).toBe(false);
      expect(cues(['quickCut', 'woundCut', 'edgeBurst'], 40, null).some(c => c.reel === 'chainSlam')).toBe(true);
    }
  }
});

it('opens a readied turn with the pillar: whole the first time, short after, and moves the turn by exactly that much', () => {
  const events = [{ type: 'shot', index: 0, zone: 4, kind: 'guard', playerDamage: 0, enemyDamage: 0, playerHp: 80, enemyHp: 60 }];
  for (const [who, a] of Object.entries(arts)) {
    expect(a.empower.whole).toBeGreaterThan(.8);
    expect(a.empower.whole).toBeLessThan(1);
    expect(a.empower.quick).toBeGreaterThan(.35); // 짧아도 빛기둥은 보인다
    expect(a.empower.quick).toBeLessThan(.5);
    const build = extra => compileTurn(events, { overlap: true, doctrineArt: true, cutChain: who, ...extra }), old = build({});
    for (const quick of [false, true]) {
      const span = a.empower[quick ? 'quick' : 'whole'], pose = quick ? 'hero-empower-quick' : 'hero-empower', now = build({ empower: { span, quick } });
      expect(a.clip(pose).row).toBe('flow');
      expect(a.clip(pose).total).toBeCloseTo(span, 3);
      expect(now.cues.filter(c => c.pose?.startsWith('hero-empower')).map(c => c.pose)).toEqual([pose]);
      expect(now.duration).toBeCloseTo(old.duration + span, 2);
      const hits = s => s.cues.filter(c => ['contact', 'arrow', 'hp'].includes(c.type)).map(c => c.t);
      hits(now).forEach((t, i) => expect(t).toBeCloseTo(hits(old)[i] + span, 2));
      now.freezes.forEach((f, i) => expect(f.t).toBeCloseTo(old.freezes[i].t + span, 2));
      // 시간이 빠진 카메라 신호는 화면을 까맣게 만든다
      for (const c of now.cues) { expect(Number.isFinite(c.t)).toBe(true); if (c.type === 'camera') expect(Number.isFinite(c.dur)).toBe(true); }
      expect(now.cues.find(c => c.type === 'camera').t).toBe(0);
      expect(build({ empower: { span, quick }, reducedMotion: true }).cues.some(c => c.pose?.startsWith('hero-empower'))).toBe(false);
    }
  }
});

it('slides back on the sent films for both fighters', () => {
  for (const a of Object.values(arts)) expect(a.clip('hero-step-back').row).toBe('flow');
});
