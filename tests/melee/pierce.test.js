import { expect, it } from 'vitest';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { blowsFor, cutShape, BLOWS } from '../../src/melee/stage/action-stage-model.js';
import { pierceCharge, pierceRings } from '../../src/melee/stage/chain-fx.js';
import { castArt } from '../../src/melee/art/cast.js';

const strike = (kinds, hp = 40) => ({ type: 'strike', kind: kinds.at(-1), kinds, name: kinds.join(' · '), enemyDamage: 14, playerHp: 80, enemyHp: hp, zone: 4 });
const cuesOf = (kinds, id = 'hero', extra) => {
  const art = castArt(id);
  return compileTurn([strike(kinds)], { cutChain: art.cutChain, cutFighter: art.cutFighter, overlap: true, ...extra }).cues;
};
const fx = (cues, name) => cues.filter(c => c.fx === name);

it('gathers at the tip and drives the rings through on the contact, with no slash drawn across a thrust', () => {
  for (const kinds of [['quickCut', 'woundCut'], ['woundCut']]) {
    const cues = cuesOf(kinds), [rings] = fx(cues, 'pierceRings'), [charge] = fx(cues, 'pierceCharge');
    const hit = cues.find(c => c.type === 'outline');
    expect(rings.t).toBeCloseTo(hit.t, 3);
    expect(charge.t + charge.dur).toBeCloseTo(rings.t, 1);
    expect(hit.pierce).toBe(true);
    expect(fx(cues, 'cutContact')).toEqual([]);
    expect(fx(cues, 'chainHit').every(c => c.t < rings.t)).toBe(true);
  }
});

it('leaves every other cut, the other fighter and reduced motion as they were', () => {
  for (const cues of [cuesOf(['quickCut', 'heroLunge']), cuesOf(['quickCut', 'woundCut'], 'liv'), cuesOf(['woundCut'], 'hero', { reducedMotion: true })]) {
    expect([...fx(cues, 'pierceRings'), ...fx(cues, 'pierceCharge')]).toEqual([]);
    expect(cues.some(c => c.pierce)).toBe(false);
  }
  expect(fx(cuesOf(['quickCut', 'heroLunge']), 'cutContact').length).toBeGreaterThan(0);
});

it('draws the trail straight ahead, behind the enemy', () => {
  const [blow] = blowsFor({ type: 'outline', kind: 'heavy', pierce: true }, { enemy: { x: 300, y: 120 } });
  expect(blow.kind).toBe('pierce');
  for (const cut of BLOWS.pierce.cuts) {
    expect(cut).toMatchObject({ type: 'line', angle: 0 });
    expect(cut.front).toBeGreaterThan(cut.back);
    expect(cutShape(cut, cut.delay + .08)).toBeTruthy();
  }
});

it('moves the rings forward and lets everything fade out', () => {
  const draw = (mod, t, opts) => {
    const xs = []; const p = { blend: (x, y, c, a) => { if (a > .05) xs.push(x); }, glow() {}, line: (x, y, x2) => xs.push(x2) };
    mod.draw(p, t, { fighter: 'hero', ...opts });
    return xs;
  };
  expect(Math.max(...draw(pierceRings, .2))).toBeGreaterThan(Math.max(...draw(pierceRings, .03)));
  expect(draw(pierceRings, .54).length).toBeLessThan(draw(pierceRings, .15).length / 4);
  expect(draw(pierceCharge, .5, { dur: .4 })).toEqual([]);
});

it('does not draw a second arc over the one already painted in the heavy cut', () => {
  const outline = extra => cuesOf(['cleave'], 'hero', extra).find(c => c.type === 'outline');
  expect(outline({ plunge: true }).drawnArc).toBe(true);
  expect(outline({}).drawnArc).toBeUndefined(); // 영상이 아직 안 왔으면 예전 궤적
  const [blow] = blowsFor({ type: 'outline', kind: 'heavy', drawnArc: true }, { enemy: { x: 300, y: 120 } });
  expect(blow.kind).toBe('cleft');
  expect(BLOWS.cleft.cuts).toEqual([]);
});
