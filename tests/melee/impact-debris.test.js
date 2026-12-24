import { describe, expect, it, vi } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { injury, impactDebris, impactMaterial } from '../../src/melee/stage/impact-debris.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { StageLife } from '../../src/melee/stage/stage-life.js';
import { Wound } from '../../src/melee/stage/wound.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const hit = { type: 'contact', t: 1, kind: 'hit', zone: 1, playerDamage: 12 };
const counter = { type: 'number', t: 1, actor: 'archer', value: 12, tone: 'deal' };
const actor = () => ({ x: 110, y: 215, tweens: [] });
const arena = () => Object.assign(Object.create(MeleeStage.prototype), {
  hero: actor(), archer: actor(), heroArt: { id: 'hero' }, state: { enemy: { id: 'BELL-B01' } },
  hitFeel: true, fx: { spawn: vi.fn() }, sound: { play: vi.fn() }, seed: 11,
  onCue: vi.fn(), sceneT: 1, actorT: 1, realT: 1, distance: 'far', speed: 1,
});

describe('the killing blow', () => {
  it.each(['hit', 'parry'])('marks lethal %s on the damage frame, never on a phase floor or a zero', kind => {
    const player = kind === 'hit';
    const receipt = (hp, damage) => compileTurn([
      { type: 'volley', turn: 1, distance: 'far', shots: 1 },
      { type: 'shot', kind, index: 0, zone: 4, profile: 'rush', red: true,
        playerDamage: player ? damage : 0, playerHp: player ? hp : 80,
        enemyDamage: player ? 0 : damage, enemyHp: player ? 80 : hp },
    ]).cues.filter(c => c.lethal);
    expect(receipt(1, 80)).toEqual([]);
    expect(receipt(0, 0)).toEqual([]);
    const fatal = receipt(0, 10);
    expect(fatal).toHaveLength(1);
    expect(fatal[0].type).toBe(player ? 'contact' : 'number');
    expect(injury(fatal[0])).toMatchObject({ lethal: true, deep: true });
  });

  it('keeps the last hit of a flurry on the hurt cel through recovery, then lands the fall', () => {
    const stage = arena();
    stage.counterPoint = () => ({ x: 335, y: 128 });
    stage.life = { spill: vi.fn() };
    stage.lastInjury = { archer: .9 };
    Object.assign(stage.archer, { pose: 'hurt', clock: { t0: 1, clip: { total: .24 } }, poseEnd: Infinity, setPose: vi.fn() });
    stage.showInjury({ ...counter, lethal: true }, 1);
    expect(stage.fx.spawn.mock.calls[0][1]).toMatchObject({ lethal: true, rapid: false });
    expect(stage.archer.poseEnd).toBeLessThan(1.24);
    stage.runCue({ type: 'pose', actor: 'archer', t: 1.3, pose: 'recover' }, false);
    expect(stage.archer.setPose).not.toHaveBeenCalled();
    stage.runCue({ type: 'pose', actor: 'archer', t: 1.6, pose: 'archer-down' }, false);
    expect(stage.archer.setPose).toHaveBeenCalledOnce();
    expect(stage.archer.fall.down).toBe(1.6);
    stage.landFall(stage.archer);
    expect(stage.archer.fall.landed).toBe(true);
    expect(stage.life.spill).toHaveBeenCalledTimes(2);
    expect(stage.sound.play).toHaveBeenLastCalledWith('collapse', { fighter: 'hero', solid: true });
  });

  it('shows stains again at the hit in a replay without accumulating any on return', () => {
    const stage = arena();
    stage.life = Object.assign(Object.create(StageLife.prototype), { now: 1, seed: 7, decals: [] });
    stage.life.spill(124, 191, injury(hit), 0);
    const live = stage.life.decals;
    stage.life.beginReplay();
    expect(stage.life.decals).toEqual([]);
    stage.showInjury({ ...hit, ground: true }, 1);
    expect(stage.life.decals).toHaveLength(1);
    expect(stage.life.decals[0].t).toBeGreaterThan(1);
    stage.life.endReplay();
    expect(stage.life.decals).toBe(live);
    stage.showInjury({ ...hit, ground: true, pierceGuard: true, t: 2 }, 2);
    expect(stage.life.decals).toHaveLength(1);
    expect(injury({ ...hit, lethal: true, pierceGuard: true })).toMatchObject({ lethal: true, graze: false });
  });

  it('waits for drops to land, caps stains and clears them without removing scuffs', () => {
    const g = { clear: vi.fn().mockReturnThis(), rect: vi.fn().mockReturnThis(), fill: vi.fn() };
    const life = Object.assign(Object.create(StageLife.prototype), { now: 1, seed: 7, decals: [], decalLayer: g });
    const stain = injury(hit);
    life.spill(69, 205, stain, .25);
    life.drawDecals();
    expect(g.rect).not.toHaveBeenCalled();
    life.now = 1.5;
    life.drawDecals();
    expect(g.fill).toHaveBeenCalledWith(expect.objectContaining({ color: 0x981532 }));
    for (let i = 0; i < 25; ++i) life.spill(i, 209, stain, .3);
    life.mark(31, 200, 2);
    expect(life.decals.filter(d => d.kind === 'spill')).toHaveLength(4);
    life.clearSpills();
    expect(life.decals.map(d => d.kind)).toEqual(['scuff']);
  });

  it('clips a wound to each drawn frame, follows the struck limb and avoids redundant uploads', () => {
    const g = { clearRect: vi.fn(), fillRect: vi.fn(), drawImage: vi.fn() };
    const update = vi.fn();
    const layer = Object.assign(Object.create(Wound.prototype), {
      g, tex: { source: { update } }, sprite: { skew: {}, scale: { copyFrom: vi.fn() } },
    });
    const mask = { frame: { x: 160, y: 320, width: 160, height: 160 }, source: { resource: {} } };
    const socketsAt = vi.fn(() => ({ 7: { x: 74, y: 130 } }));
    const body = { art: { socketsAt }, cur: { row: 'travel', i: 5 }, white: { texture: mask },
      sprite: { rotation: .08, skew: { x: .01 }, scale: {} } };
    const wound = { ...injury(hit), zone: 7, seed: 4 };
    layer.apply(body, wound, .2);
    layer.apply(body, wound, .21);
    expect(update).toHaveBeenCalledOnce();
    expect(socketsAt).toHaveBeenCalledWith('travel', 5);
    expect(g.drawImage).toHaveBeenCalledWith(mask.source.resource, 160, 320, 160, 160, 0, 0, 160, 160);
    expect(g.globalCompositeOperation).toBe('source-over');
    expect(layer.sprite.rotation).toBe(.08);
    body.white.texture = { ...mask };
    layer.apply(body, wound, .21);
    expect(update).toHaveBeenCalledTimes(2);
  });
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
    expect(turn.cues).toContainEqual(expect.objectContaining({ t: receipts[0].t, type: 'pose', pose: 'archer-sway' }));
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
    Object.assign(stage.hero, { clock: { t0: 1, clip: { total: .2 } }, poseEnd: Infinity });
    stage.showInjury({ ...hit, shot: 3, pierceGuard: true, lethal: true }, 1);
    expect(stage.fx.spawn.mock.calls[2][1]).toMatchObject({ x: 112, y: 137, lethal: true, graze: false });
    expect(stage.hero.fall).toBeDefined();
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
