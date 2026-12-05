import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { STATE_CUES, compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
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

  // Replays a compiled turn's pose cues on a ClipClock the way the stage does: ×1 ticks through on the actor
  // clock; skip applies every pose cue at its own actor time, then settles.
  const replay = (script, actor, mode) => {
    const clock = new ClipClock(actor === 'hero' ? HERO : ARCHER_ART);
    clock.set(actor === 'hero' ? 'hero-idle-a' : 'archer-idle', 0);
    const poses = script.cues.filter((c) => c.type === 'pose' && c.actor === actor);
    const at = (t) => t - frozenBefore(script, t);
    if (mode === 'skip') {
      for (const c of poses) clock.set(c.pose, at(c.t));
      clock.settle(at(script.cues[0].t));
    } else {
      let i = 0;
      for (let t = 0; t <= script.duration + 2; t += 1 / 60) {
        while (i < poses.length && poses[i].t <= t) clock.set(poses[i].pose, at(poses[i++].t));
        clock.tick(at(Math.min(t, script.duration)) + Math.max(0, t - script.duration));
      }
    }
    // a looping clip (idle breathing) may sit on any frame; a one-shot must end on the same one
    return clock.clip.loop ? { pose: clock.pose, row: clock.cur.row } : { pose: clock.pose, ...clock.cur };
  };

  it('×1 playback and skip leave every actor on the same pose and frame (real battles)', () => {
    for (const [seed, strat] of [[31, 'greedy'], [7, 'rush'], [12, 'precise']]) {
      let st = createBattle(seed);
      for (let turns = 0; st.phase === 'plan' && turns < 30; turns++) {
        const r = commitTurn(st, STRATEGIES[strat](st));
        const s = compileTurn(r.events);
        for (const actor of ['hero', 'archer']) expect(replay(s, actor, 'skip')).toEqual(replay(s, actor, 'x1'));
        st = r.state;
      }
    }
  });

  it('the clip clock keeps loop phase across a clock rebase and hands finished one-shots to their follow-up', () => {
    const c = new ClipClock(HERO);
    c.set('hero-idle-a', 0);
    c.tick(0.45);
    const before = c.cur.i;
    c.rebase(-0.45); // a new script restarts the scene clock at 0
    c.tick(0);
    expect(c.cur.i).toBe(before);
    c.set('hero-ready', 0.1); // same row, looping: no restart
    expect(c.cur.i).toBe(before);
    c.set('hero-hit-mid', 1);
    c.tick(1 + HERO.clip('hero-hit-mid').total + 0.01);
    expect(c.pose).toBe('hero-ready');
    c.set('hero-victory', 2);
    expect(c.set('hero-victory', 3, { keep: true })).toBeNull(); // a re-shown settled scene does not replay
    c.settle(2);
    expect(c.cur).toEqual({ row: 'victory', i: 3 });
  });

  it('cues that move actors are state cues, so skip puts everyone where ×1 does (regression: finisher win)', () => {
    for (const type of ['pose', 'dash', 'teleport', 'hp', 'phase', 'result', 'camera']) expect(STATE_CUES.has(type)).toBe(true);
    const s = compileTurn([volley('close'), shot({ kind: 'parry', enemyDamage: 120, enemyHp: 0, finisher: true }), { type: 'end', result: 'won' }]);
    expect(s.cues.some((c) => c.type === 'teleport' && c.to === 'pastArcher')).toBe(true);
    // everything else is presentation that clearTransient() wipes at the end of a turn
    for (const c of s.cues) if (!STATE_CUES.has(c.type)) expect(['sfx', 'shake', 'zoom', 'flash', 'dim', 'whiteout', 'knock', 'lunge', 'squash', 'afterimage', 'impactFrame', 'arrow', 'contact', 'fx', 'number', 'label', 'haptic']).toContain(c.type);
  });
});
