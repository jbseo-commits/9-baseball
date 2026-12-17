import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle, FIGHTERS } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { ROW, STATE_CUES, compileTurn, contactPose, frozenBefore, zoneReact } from '../../src/melee/stage/timeline.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { wardRibbon } from '../../src/melee/stage/fx.js';
import { ARCHER_ART, CELL, HERO, PIVOT, missingPoses } from '../../src/melee/art/assets.js';
import { finisherArtFor } from '../../src/melee/art/finisher.js';
import { createFrame, createFx, hex } from '../../src/vendor/pixelfx/core/index.js';
import karnaWards from '../../assets/melee/fighters-wards-v1/karna.json';
import heroData from '../../assets/melee/v1/hero.json';
import archerData from '../../assets/melee/v1/archer.json';

const shot = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far', retreat = false) => ({ type: 'volley', turn: 1, distance, shots: 1, retreat });
const poseAt = (s, actor, t) => s.cues.filter((c) => c.type === 'pose' && c.actor === actor && c.t <= t).at(-1);

describe('ward transition rendering', () => {
  it.each([
    { fighter: 'the black swordsman', palette: undefined, colors: ['#3d899e', '#91d7dc', '#e6ffff'] },
    { fighter: 'Karna', palette: karnaWards.wardPalette, colors: karnaWards.wardPalette },
  ])('draws the sweep in the expected colors for $fighter', ({ palette, colors }) => {
    const frame = createFrame(128, 128);
    const ribbon = createFx(wardRibbon, {
      from: { grip: { x: 50, y: 70 }, tip: { x: 95, y: 40 } },
      to: { grip: { x: 73, y: 64 }, tip: { x: 88, y: 110 } },
      dur: 0.24,
      palette,
    });
    ribbon.update(0.14);
    ribbon.draw(frame);
    for (const color of colors) expect(frame.color).toContain(hex(color) >>> 0);
  });
});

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
      [volley('close'), shot({ kind: 'parry', enemyDamage: 20, heavy: true })],
    ]) for (const c of compileTurn(ev).cues) if (c.type === 'pose') seen.add(c.pose);
    expect(seen.size).toBeGreaterThan(15);
    expect(missingPoses([...seen])).toEqual([]);
  });

  it('every frame of both rosters is addressable, on the 160 px cell with the feet pivot', () => {
    expect(CELL).toBe(160);
    expect(PIVOT).toEqual([80, 144]);
    for (const [art, data] of [[HERO, HERO.data], [ARCHER_ART, archerData]]) {
      const count = Object.values(data.rows).reduce((n, r) => n + r.frames.length, 0);
      expect(art.frames).toHaveLength(count);
      for (const f of art.frames) {
        expect(f.x % CELL).toBe(0);
        expect(f.y % CELL).toBe(0);
      }
    }
    for (const [row, r] of Object.entries(HERO.data.rows)) expect(HERO.data.sockets[row]).toHaveLength(r.frames.length);
    for (const [row, r] of Object.entries(archerData.rows)) expect(archerData.points[row]).toHaveLength(r.frames.length);
  });

  it('meets every arrow on the registered ward and keeps a raised guard before contact', () => {
    for (let zone = 0; zone < 9; zone++) {
      const s = compileTurn([volley(), shot({ zone })]);
      const contact = s.cues.find((c) => c.type === 'contact').t;
      const raise = s.cues.find((c) => c.pose === `hero-guard-${ROW[zone]}`);
      expect(raise.t).toBeLessThan(contact);
      const pose = poseAt(s, 'hero', contact).pose;
      expect(HERO.clip(pose)).toMatchObject({ row: 'wards' });
      expect(HERO.frameAt(HERO.clip(pose), 0).i).toBe(zone);
      expect(HERO.wards[zone].contact).toHaveLength(2);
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
    expect(STATE_CUES.has('bowFocus')).toBe(false);
    for (const c of s.cues) if (!STATE_CUES.has(c.type)) expect(['sfx', 'shake', 'zoom', 'flash', 'dim', 'whiteout', 'knock', 'lean', 'lunge', 'squash', 'afterimage', 'impactFrame', 'finisherCutIn', 'bowFocus', 'arrow', 'contact', 'fx', 'number', 'label', 'haptic', 'bloom', 'snap', 'accent', 'outline']).toContain(c.type);
  });

  it('shows the finisher cut-in on the existing charge and cut, then reveals the damage beat', () => {
    const attack = shot({ kind: 'parry', enemyDamage: 40, enemyHp: 80, finisher: true });
    const events = [volley('close'), attack, { type: 'move', reason: 'knockback', from: 'close', to: 'mid' }, { type: 'turn' }];
    const turn = compileTurn(events);
    const { cues } = turn;
    const ready = cues.find((c) => c.pose === 'hero-finisher-ready');
    const cut = cues.find((c) => c.pose === 'hero-finisher-cut');
    const damage = cues.find((c) => c.type === 'number' && c.tone === 'finisher');
    const overlay = cues.filter((c) => c.type === 'finisherCutIn');
    expect(overlay.map(({ t, phase }) => [t, phase])).toEqual([[ready.t, 'focus'], [cut.t, 'slash'], [damage.t, null]]);
    expect(cues.indexOf(overlay[2])).toBeLessThan(cues.indexOf(damage));
    expect(STATE_CUES.has('finisherCutIn')).toBe(false);
    expect(cues.some((c) => c.type === 'label' && c.text === '일섬')).toBe(false);

    const reduced = compileTurn(events, { reducedMotion: true }).cues;
    expect(reduced).toContainEqual({ t: ready.t, type: 'label', text: '일섬', tone: 'finisher', at: 'center' });
    expect(reduced.some((c) => c.type === 'finisherCutIn')).toBe(false);
    expect(reduced.filter((c) => STATE_CUES.has(c.type))).toEqual(cues.filter((c) => STATE_CUES.has(c.type)));
    expect(compileTurn([volley('close'), { ...attack, finisher: false }]).cues.some((c) => c.type === 'finisherCutIn')).toBe(false);

    const fallback = compileTurn(events, { finisherCutIn: false });
    expect(fallback.cues).toContainEqual({ t: ready.t, type: 'label', text: '일섬', tone: 'finisher', at: 'center' });
    expect(fallback.cues.some((c) => c.type === 'finisherCutIn')).toBe(false);
    expect(fallback.cues.filter((c) => STATE_CUES.has(c.type))).toEqual(cues.filter((c) => STATE_CUES.has(c.type)));
    expect([fallback.duration, fallback.freezes, fallback.slows]).toEqual([turn.duration, turn.freezes, turn.slows]);
  });

  it('ships a dedicated two-shot WebP for each playable fighter', () => {
    for (const { id } of FIGHTERS) {
      expect(finisherArtFor(id)).toMatch(new RegExp(`/finisher-cinematic-v1/${id}\\.webp$`));
    }
  });

  it('the arrow is aimed at the frame the hero shows the instant it lands (tip meets the impact effect)', () => {
    for (const kind of ['hit', 'guard', 'parry']) {
      for (const zone of [1, 4, 8]) {
        const s = compileTurn([volley(), shot({ kind, zone, covered: kind !== 'hit', playerDamage: kind === 'hit' ? 9 : 0, enemyDamage: kind === 'parry' ? 6 : 0 })]);
        const contact = s.cues.find((c) => c.type === 'contact').t;
        const pose = contactPose(kind, zone);
        expect(poseAt(s, 'hero', contact).pose).toBe(pose);
        const clip = HERO.clip(pose);
        expect(HERO.socketsStart(pose)).toEqual(HERO.socketsAt(clip.row, HERO.frameAt(clip, 0).i));
      }
    }
  });

  it('where an arrow lands decides how the body gives: head snaps back, gut folds, a leg buckles', () => {
    const w = 0.6;
    expect(zoneReact(1, w).rot).toBeLessThan(zoneReact(0, w).rot); // the head snaps back hardest
    expect(zoneReact(0, w).rot).toBeLessThan(0);
    expect(zoneReact(4, w).rot).toBeGreaterThan(0); // folds forward over the gut
    for (const z of [6, 7, 8]) expect(zoneReact(z, w).dip).toBeGreaterThan(zoneReact(4, w).dip); // the knees go
    for (let z = 0; z < 9; z++) expect(zoneReact(z, w)).not.toHaveProperty('dy'); // a buckle never lifts the feet off their shadow
    expect(zoneReact(8, w).rot).toBeGreaterThan(0); // the front leg tips the body forward, the back leg back
    expect(zoneReact(6, w).rot).toBeLessThan(0);
    expect(zoneReact(2, w).push).toBeGreaterThan(zoneReact(0, w).push); // the side facing the archer takes the shove
    // a harder hit leans further; a block only nudges
    expect(Math.abs(zoneReact(1, 1).rot)).toBeGreaterThan(Math.abs(zoneReact(1, 0).rot));
    for (let z = 0; z < 9; z++) expect(Math.abs(zoneReact(z, 1, 'guard').rot)).toBeLessThan(Math.abs(zoneReact(z, 1).rot) + 1e-9);
    // every hit leans the hero; the knock follows the column
    const s = compileTurn([volley(), shot({ kind: 'hit', zone: 2, covered: false, playerDamage: 15 }), shot({ index: 1, kind: 'hit', zone: 0, covered: false, playerDamage: 15 })]);
    const leans = s.cues.filter((c) => c.type === 'lean');
    const knocks = s.cues.filter((c) => c.type === 'knock' && c.actor === 'hero');
    expect(leans).toHaveLength(2);
    expect(Math.abs(knocks[0].dx)).toBeGreaterThan(Math.abs(knocks[1].dx));
    expect(ROW[2]).toBe('high');
  });

  it('a 강반격 parry plays its own two-handed cut, landing on the heavy_counter strike frame', () => {
    const s = compileTurn([volley('close'), shot({ kind: 'parry', zone: 4, enemyDamage: 23, heavy: true })]);
    const start = s.cues.find((c) => c.pose === 'hero-heavy-counter');
    const strike = s.cues.find((c) => c.type === 'fx' && c.fx === 'heavyCounterSlash');
    expect(start && strike).toBeTruthy();
    expect(HERO.frameAt(HERO.clip('hero-heavy-counter'), strike.t - start.t).i).toBe(heroData.events.heavy_counter);
    expect(s.cues.some((c) => c.type === 'label' && c.text === '강반격!')).toBe(true);
    expect(s.cues.filter((c) => c.t === strike.t && c.type === 'sfx').map(({ id }) => id)).toEqual(['heavyCounter']);
    expect(s.cues.some((c) => c.pose === 'hero-counter')).toBe(false);
    // at range the bat-back is faster and gilded
    const r = compileTurn([volley('mid'), shot({ kind: 'parry', zone: 4, enemyDamage: 18, heavy: true })]);
    const back = r.cues.find((c) => c.type === 'arrow' && c.back);
    expect(back).toMatchObject({ heavy: true, dur: .112 });
    expect(r.cues.find(c => c.type === 'hp').t).toBeCloseTo(back.t + back.dur, 3);
    // a plain parry is unchanged
    const plain = compileTurn([volley('close'), shot({ kind: 'parry', zone: 4, enemyDamage: 15 })]);
    expect(plain.cues.some((c) => c.pose === 'hero-counter')).toBe(true);
    expect(plain.cues.some((c) => c.text === '강반격!')).toBe(false);
  });
});
