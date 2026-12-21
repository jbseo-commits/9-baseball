import { describe, expect, it, vi } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { injury, impactDebris, impactMaterial } from '../../src/melee/stage/impact-debris.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const hit = { type: 'contact', t: 1, kind: 'hit', zone: 1, playerDamage: 12 };
const counter = { type: 'number', t: 1, actor: 'archer', value: 12, tone: 'deal' };
const actor = () => ({ x: 110, y: 215, tweens: [] });
const arena = () => Object.assign(Object.create(MeleeStage.prototype), {
  hero: actor(), archer: actor(), heroArt: { id: 'hero' }, state: { enemy: { id: 'BELL-B01' } },
  hitFeel: true, fx: { spawn: vi.fn() }, sound: { play: vi.fn() }, seed: 11,
  onCue: vi.fn(), sceneT: 1, actorT: 1, realT: 1, distance: 'far',
});

describe('injuries at the resolved impact', () => {
  it('does not treat ward sparks, zero hits, non-combat HP costs or evasion as wounds', () => {
    for (const c of [
      ...['guard', 'parry', 'evade'].map(kind => ({ ...hit, kind })),
      { ...hit, playerDamage: 0 }, { ...hit, pierceGuard: true, playerDamage: 0 },
      { ...counter, value: 0 }, { ...counter, actor: 'hero' }, { type: 'hp', fatigue: 8 },
    ]) expect(injury(c)).toBeNull();
    expect(injury({ ...hit, pierceGuard: true }).force).toBeLessThan(injury(hit).force);
    expect(injury({ ...hit, red: true }).force).toBeGreaterThan(injury(hit).force);
    expect(injury({ ...counter, tone: 'finisher' }).force).toBeGreaterThan(injury(counter).force);
  });

  it('sends the far shooter into hurt precisely when the projectile returns', () => {
    const turn = compileTurn([{ type: 'volley', turn: 1, distance: 'far', shots: 1, retreat: false },
      { type: 'shot', kind: 'parry', index: 0, zone: 4, profile: 'rush', playerDamage: 0, enemyDamage: 14, enemyHp: 86, playerHp: 100 }]);
    const returns = turn.cues.find(c => c.type === 'arrow' && c.back);
    const receipts = turn.cues.filter(c => injury(c));
    expect(receipts).toHaveLength(1);
    expect(receipts[0].t).toBeCloseTo(returns.t + returns.dur, 3);
    expect(turn.cues).toContainEqual(expect.objectContaining({ t: receipts[0].t, type: 'pose', pose: 'archer-hit' }));
  });

  it('a ground attack needs neither a muzzle nor an incoming projectile', () => {
    const stage = arena();
    stage.runCue({ ...hit, zone: 6, ground: true }, false);
    const [[fx, options, clock]] = stage.fx.spawn.mock.calls;
    expect(fx).toBe(impactDebris);
    expect(options).toMatchObject({ ground: true, x: 110, y: 208, dir: -1, material: 'blood' });
    stage.sceneT += .06;
    expect(clock.elapsed()).toBeCloseTo(.06);
    expect(stage.hero.tweens[0].t0).toBeGreaterThan(stage.actorT);
    expect(stage.sound.play).toHaveBeenCalledWith('wound', expect.objectContaining({ fighter: 'hero' }));
  });

  it('takes the authored projectile tangent and impact point, never the weapon for a leak', () => {
    const stage = arena();
    stage.ordnance = { arms: [{ cue: { visual: {}, shot: 3 }, from: { x: 300, y: 125 },
      pattern: { travel: 'arc' }, impact: { x: 108, y: 125 } }] };
    stage.showInjury({ ...hit, shot: 3 }, 1);
    expect(stage.fx.spawn.mock.calls[0][1]).toMatchObject({ x: 108, y: 125 });
    expect(stage.fx.spawn.mock.calls[0][1].slope).toBeGreaterThan(0);
    stage.zonePoint = () => ({ x: 112, y: 137 });
    stage.showInjury({ ...hit, shot: 3, pierceGuard: true }, 1);
    expect(stage.fx.spawn.mock.calls[1][1]).toMatchObject({ x: 112, y: 137, graze: true });
    expect(stage.sound.play).toHaveBeenCalledTimes(1);
  });

  it('leaves no new motion or audio on skip, motion reduction or legacy playback', () => {
    const stage = arena();
    stage.runCue(hit, true);
    stage.runCue(counter, true);
    stage.reducedMotion = true;
    stage.showInjury(counter, 1);
    stage.reducedMotion = false;
    stage.hitFeel = false;
    stage.showInjury(hit, 1);
    expect(stage.sound.play).not.toHaveBeenCalled();
    expect(stage.fx.spawn).not.toHaveBeenCalled();
    expect(stage.hero.tweens).toHaveLength(0);
    expect(stage.archer.tweens).toHaveLength(0);
  });

  it('breaks a housing at the chest and keeps flesh for the duel archer', () => {
    const stage = arena();
    stage.counterPoint = () => ({ x: 361, y: 142 });
    stage.showInjury(counter, 1);
    expect(stage.fx.spawn.mock.calls[0][1]).toMatchObject({ x: 361, y: 142, dir: 1, material: 'brass' });
    expect(stage.sound.play).toHaveBeenCalledWith('fracture', expect.anything());
    expect(impactMaterial('archer')).toBe('blood');
    expect(impactMaterial('REEL-N03')).toBe('iron');
    expect(impactMaterial('KILN-B01')).toBe('kiln');
    expect(impactMaterial('ROOT-N01')).toBe('sap');
  });
});

it.each([hit, counter])('paints directional, repeatable debris that settles on the floor for $type', cue => {
  const opts = { ...injury(cue, 'GLASS-E01'), seed: 17, x: 240, y: 132, slope: 0, floor: 90 };
  const frameAt = (age, steps) => {
    const fx = createFx(impactDebris, opts);
    for (let i = 0; i < steps; ++i) fx.update(age / steps);
    const frame = createFrame(480, 270);
    fx.draw(frame);
    return Array.from(frame.color.keys()).filter(i => frame.color[i]);
  };
  const burst = frameAt(.1, 1);
  expect(burst).toEqual(frameAt(.1, 6));
  const reach = burst.map(i => (i % 480 - opts.x) * opts.dir);
  expect(Math.max(...reach)).toBeGreaterThan(48);
  expect(reach.filter(v => v > 0).length).toBeGreaterThan(reach.length * .7);
  const floor = frameAt(.75, 1);
  expect(floor.length).toBeGreaterThan(0);
  expect(floor.every(i => Math.abs(Math.floor(i / 480) - 222) <= 2)).toBe(true);
  expect(frameAt(1.5, 1)).toHaveLength(0);
});

it('keeps each rapid hit visible without stacking the second knee dip or three full sound tails', () => {
  const stage = arena();
  stage.counterPoint = () => ({ x: 355, y: 152 });
  for (const t of [1, 1.16, 1.32]) stage.showInjury({ ...counter, t }, t);
  expect(stage.fx.spawn).toHaveBeenCalledTimes(3);
  expect(stage.archer.tweens).toHaveLength(1);
  const [first, second, third] = stage.sound.play.mock.calls.map(([, o]) => o.force);
  expect(second).toBeLessThan(first);
  expect(third).toBe(second);
});
