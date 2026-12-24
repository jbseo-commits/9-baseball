import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import React from 'react';
import { BLOWS, blowsFor, cutShape, easeMix, pullback, sceneTint, shardAt, SHARD_LIFE } from '../../src/melee/stage/action-stage-model.js';
import { ROOT_LAYER } from '../../src/melee/stage/stage-layers.js';
import { BELL_CUT, compileTurn } from '../../src/melee/stage/timeline.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { candidatePlans } from '../../src/melee/engine/bots.js';
import { BellCut, isBellCut } from '../../src/melee/ui/BellCut.jsx';

const plain = { z: 1.09, x: -21, y: -14 };

/** 조건에 맞는 실제 한 턴을 엔진에서 찾는다. 사건을 손으로 지어내지 않는다. */
function findTurn(startDistance, ok) {
  for (let seed = 1; seed < 120; seed++) {
    const battle = createBattle(seed, { startDistance, fighter: 'hero' });
    for (const raw of candidatePlans(battle)) {
      const { events } = commitTurn(battle, raw.plan ?? raw);
      if (ok(events)) return events;
    }
  }
  throw new Error('no such turn');
}
const shots = events => events.filter(e => e.type === 'shot');
const advance = findTurn('far', ev => shots(ev).length === 1 && shots(ev)[0].kind === 'parry' && ev.some(e => e.type === 'move' && e.reason === 'advance'));
const finisher = findTurn('close', ev => shots(ev).some(e => e.finisher));
const outcome = script => script.cues.filter(c => ['hp', 'number', 'contact', 'result'].includes(c.type)).map(({ t, ...c }) => c);

describe('action stage model', () => {
  it('leaves the planning picture untouched', () => {
    expect(pullback(plain, 0)).toEqual(plain);
    expect(sceneTint(0)).toBe(0xffffff);
  });

  it('steps back during action and keeps the feet on the painted floor', () => {
    const wide = pullback(plain, 1), tall = pullback(plain, 1, true);
    expect(wide.z / plain.z).toBeCloseTo(.74);
    expect(tall.z).toBeGreaterThan(wide.z);
    const foot = v => v.y + v.z * 236;
    expect(foot(wide)).toBeGreaterThan(205);
    expect(foot(wide)).toBeLessThan(240);
  });

  it('darkens fast, returns slower, and jumps straight there with reduced motion', () => {
    expect(easeMix(0, true, .08)).toBeCloseTo(.5);
    expect(easeMix(1, false, .08)).toBeGreaterThan(.7);
    expect(easeMix(0, true, .001, true)).toBe(1);
    expect(easeMix(.5, true, 9)).toBe(1);
  });

  it('answers each visible blow with one trail and ignores everything else', () => {
    const p = { ward: { x: 150, y: 150 }, enemy: { x: 390, y: 150 }, bow: { x: 380, y: 140 }, hero: { x: 130, y: 170 } };
    const kinds = c => blowsFor(c, p).map(b => b.kind);
    expect(kinds({ type: 'contact', kind: 'parry' })).toEqual(['parry']);
    expect(kinds({ type: 'contact', kind: 'guard' })).toEqual(['guard']);
    expect(kinds({ type: 'contact', kind: 'hit', playerDamage: 9 })).toEqual(['nick']);
    expect(kinds({ type: 'contact', kind: 'hit', playerDamage: 15 })).toEqual(['hurt']);
    expect(kinds({ type: 'contact', kind: 'evade' })).toEqual([]);
    expect(kinds({ type: 'arrow' })).toEqual(['loose']);
    expect(kinds({ type: 'arrow', red: true })).toEqual(['heavyLoose']);
    expect(kinds({ type: 'arrow', back: true })).toEqual(['reply']);
    expect(kinds({ type: 'outline', kind: 'counter' })).toEqual(['tap']);
    expect(kinds({ type: 'outline', kind: 'heavy' })).toEqual(['strike']);
    expect(kinds({ type: 'outline', kind: 'finisher' })).toEqual([]);
    expect(kinds({ type: 'dash', to: 'mid' })).toEqual(['dash']);
    expect(kinds({ type: 'dash', to: 'far', who: 'archer' })).toEqual([]);
    expect(kinds({ type: 'hp' })).toEqual([]);
    expect(blowsFor({ type: 'arrow', back: true }, {})).toEqual([]);
  });

  it('draws the counter larger than a body, then clears it, with finite points throughout', () => {
    for (const kind of Object.values(BLOWS)) {
      for (const cut of kind.cuts) for (let age = 0; age < 1; age += .016) {
        const shape = cutShape(cut, age, .3);
        if (shape) for (const pts of [shape.edge, shape.body]) expect(pts.every(Number.isFinite)).toBe(true);
      }
      expect(kind.cuts.every(cut => cutShape(cut, SHARD_LIFE) === null)).toBe(true);
      for (let i = 0; i < kind.shards; i++) expect(shardAt(kind, i, SHARD_LIFE, 3)).toBeNull();
    }
    const xs = cutShape(BLOWS.strike.cuts[0], .06).body.filter((_, i) => i % 2 === 0);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(160); // 주인공 몸 폭은 약 110
  });

  it('replays identical debris for the same seed', () => {
    expect(shardAt(BLOWS.strike, 4, .2, 7)).toEqual(shardAt(BLOWS.strike, 4, .2, 7));
  });

  it('keeps the shade under the fighters and the front trails under the screen layers', () => {
    expect(ROOT_LAYER.ACTION_SHADE).toBeLessThan(ROOT_LAYER.STRIKE_BACK);
    expect(ROOT_LAYER.ACTION_BACK).toBeLessThan(ROOT_LAYER.WORLD);
    expect(ROOT_LAYER.ACTION_FRONT).toBeGreaterThan(ROOT_LAYER.WORLD);
    expect(ROOT_LAYER.ACTION_FRONT).toBeLessThan(ROOT_LAYER.SCREEN);
  });
});

describe('overlapping exchange', () => {
  it('starts the step in while the return is still landing, with the same result', () => {
    const before = compileTurn(advance), after = compileTurn(advance, { overlap: true });
    const gap = s => s.cues.find(c => c.type === 'dash').t - s.cues.find(c => c.type === 'outline').t;
    expect(gap(after)).toBeLessThan(gap(before) - .15);
    expect(gap(after)).toBeGreaterThan(0);
    expect(outcome(after)).toEqual(outcome(before));
  });

  it('does nothing with reduced motion', () => {
    expect(compileTurn(advance, { overlap: true, reducedMotion: true })).toEqual(compileTurn(advance, { reducedMotion: true }));
  });
});

describe('bell cut', () => {
  it('holds one bell, splits it, and clears before the blow lands', () => {
    const script = compileTurn(finisher, { bellCut: true });
    const phases = script.cues.filter(c => c.type === 'finisherCutIn');
    expect(phases.map(c => c.phase)).toEqual(['bell', 'split', null]);
    const clock = turnClock(script);
    const shown = clock.time(phases[2].t) - clock.time(phases[0].t);
    expect(shown).toBeCloseTo(BELL_CUT.hold + BELL_CUT.split, 1);
    const number = script.cues.find(c => c.type === 'number' && c.tone === 'finisher');
    expect(number.t).toBeGreaterThan(phases[2].t);
    expect(clock.time(number.t) - clock.time(phases[2].t)).toBeLessThan(.5);
  });

  it('changes no damage, and stays away from other battles and reduced motion', () => {
    expect(outcome(compileTurn(finisher, { bellCut: true }))).toEqual(outcome(compileTurn(finisher)));
    expect(compileTurn(finisher).cues.some(c => isBellCut(c.phase))).toBe(false);
    expect(compileTurn(finisher, { bellCut: true, reducedMotion: true })).toEqual(compileTurn(finisher, { reducedMotion: true }));
  });

  it('never takes a touch and leaves the layout when idle', () => {
    expect(renderToStaticMarkup(<BellCut phase={null} />)).toMatch(/class="bell-cut" hidden=""/);
    expect(renderToStaticMarkup(<BellCut phase="focus" />)).toMatch(/hidden=""/);
    expect(renderToStaticMarkup(<BellCut phase="split" />)).not.toMatch(/hidden=""/);
    const css = readFileSync(new URL('../../src/melee/ui/bell-cut.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.bell-cut \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.bell-cut\[hidden\] \{ display: none; \}/);
  });
});
