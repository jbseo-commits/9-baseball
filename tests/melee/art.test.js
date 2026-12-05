import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { ARCHER_ART, CELL, HERO, PIVOT, missingPoses } from '../../src/melee/art/assets.js';
import heroData from '../../assets/melee/v1/hero.json';
import archerData from '../../assets/melee/v1/archer.json';

const shot = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far', retreat = false) => ({ type: 'volley', turn: 1, distance, shots: 1, retreat });
const poseAt = (s, actor, t) => s.cues.filter((c) => c.type === 'pose' && c.actor === actor && c.t <= t).at(-1);

describe('melee art clips', () => {
  it('every pose the timeline cues over real battles has a clip (no silent fallback to idle)', () => {
    const seen = new Set();
    for (const [seed, strat] of [[31, 'greedy'], [7, 'rush'], [12, 'precise'], [99, 'greedy'], [5, 'rush']]) {
      let st = createBattle(seed);
      for (let turns = 0; st.phase === 'plan' && turns < 30; turns++) {
        const r = commitTurn(st, STRATEGIES[strat](st));
        for (const c of compileTurn(r.events).cues) if (c.type === 'pose') seen.add(c.pose);
        st = r.state;
      }
    }
    // the synthetic events cover the branches a short battle may not reach
    for (const ev of [
      [volley('far', true), shot({ kind: 'hit', covered: false, playerDamage: 6 })],
      [volley('close'), shot({ kind: 'parry', enemyDamage: 6 })],
      [volley('close'), shot({ kind: 'parry', enemyDamage: 30, finisher: true })],
      [volley('mid'), shot({ red: true, kind: 'guard', zone: 0 }), shot({ index: 1, kind: 'hit', zone: 8, covered: false, playerDamage: 9 })],
    ]) for (const c of compileTurn(ev).cues) if (c.type === 'pose') seen.add(c.pose);
    expect(seen.size).toBeGreaterThan(15);
    expect(missingPoses([...seen])).toEqual([]);
  });

  it('every frame of both rosters is addressable, on the 160 px cell with the feet pivot', () => {
    expect(CELL).toBe(160);
    expect(PIVOT).toEqual([80, 144]);
    for (const [art, data] of [[HERO, heroData], [ARCHER_ART, archerData]]) {
      const count = Object.values(data.rows).reduce((n, r) => n + r.frames.length, 0);
      expect(art.frames).toHaveLength(count);
      for (const f of art.frames) {
        expect(f.x % CELL).toBe(0);
        expect(f.y % CELL).toBe(0);
      }
    }
    for (const [row, r] of Object.entries(heroData.rows)) expect(heroData.sockets[row]).toHaveLength(r.frames.length);
    for (const [row, r] of Object.entries(archerData.rows)) expect(archerData.points[row]).toHaveLength(r.frames.length);
  });

  it('the guard is on its block frame when the arrow lands', () => {
    for (const row of ['high', 'mid', 'low']) {
      const zone = { high: 1, mid: 4, low: 7 }[row];
      const s = compileTurn([volley(), shot({ zone })]);
      const contact = s.cues.find((c) => c.type === 'contact').t;
      const raise = s.cues.find((c) => c.pose === `hero-guard-${row}`);
      const clip = HERO.clip(raise.pose);
      expect(HERO.frameAt(clip, contact - raise.t).i).toBe(2);
      expect(poseAt(s, 'hero', contact).pose).toBe(`hero-block-${row}`);
    }
  });

  it('the close counter is on its cut frame when the strike lands, and the archer aims at the shot row', () => {
    const s = compileTurn([volley('close'), shot({ kind: 'parry', zone: 7, enemyDamage: 6 })]);
    const counter = s.cues.find((c) => c.pose === 'hero-counter');
    const strike = s.cues.find((c) => c.type === 'fx' && c.fx === 'counterSlash');
    expect(HERO.frameAt(HERO.clip('hero-counter'), strike.t - counter.t).i).toBe(heroData.events.counter);
    expect(s.cues.some((c) => c.pose === 'archer-draw-low')).toBe(true);
    const release = s.cues.find((c) => c.pose === 'archer-loose');
    expect(ARCHER_ART.frameAt(ARCHER_ART.clip('archer-loose'), 0).i).toBe(archerData.events.attack);
    expect(release).toBeTruthy();
  });

  it('a retreat volley is loosed from the backstep rows', () => {
    const s = compileTurn([volley('mid', true), shot({ kind: 'hit', covered: false, playerDamage: 6 })]);
    expect(s.cues.some((c) => c.pose === 'archer-draw-retreat')).toBe(true);
    expect(s.cues.some((c) => c.pose === 'archer-loose-retreat')).toBe(true);
  });

  it('one-shots hold their last frame; loops wrap; follow-ups are known poses', () => {
    const hit = HERO.clip('hero-hit-mid');
    expect(HERO.frameAt(hit, 99).i).toBe(3);
    const idle = HERO.clip('hero-idle-a');
    expect(HERO.frameAt(idle, idle.total + 0.01).i).toBe(0);
    for (const name of ['hero-hit-mid', 'hero-land', 'hero-block-low']) expect(HERO.known(HERO.clip(name).next)).toBe(true);
    for (const name of ['archer-loose', 'archer-hit', 'archer-backstep']) expect(ARCHER_ART.known(ARCHER_ART.clip(name).next)).toBe(true);
  });
});
