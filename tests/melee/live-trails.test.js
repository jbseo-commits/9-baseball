import { describe, expect, it } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { braceLight } from '../../src/melee/stage/growth-fx.js';
import { bladeRibbon, footTurn, masterySweep, strideWake, supportStep } from '../../src/melee/stage/technique-fx.js';
import { MASTERY_FX } from '../../src/melee/stage/mastery-fx.js';

function stageFor(fighter) {
  const sprites = [];
  const layer = (front) => ({
    spawn(effect, opts, args = {}) {
      sprites.push({ front, effect, opts, follow: args.follow });
    },
  });
  const hero = {
    view: { x: 150 }, plant: { y: 222 }, k: 1.25,
    painted(x, y) { return { x: this.view.x + x * this.k, y: 32 + y * this.k }; },
  };
  const stage = Object.assign(Object.create(MeleeStage.prototype), {
    hero, heroArt: FIGHTER_ART[fighter], fx: layer(true), fxBack: layer(false),
  });
  return { sprites, stage, hero, draw: () => MeleeStage.prototype.trackSteel.call(stage) };
}

describe('live motion traces', () => {
  it.each(['hero', 'liv', 'karna', 'sera', 'ines'])('%s does not repeat the painted pivot or return to idle inside its mastery', id => {
    const art = battleArt(FIGHTER_ART[id]);
    const motions = Object.entries(art.masteryMotion).filter(([, m]) => m.entry);
    expect(motions).toHaveLength(4);
    for (const [key, move] of motions) {
      const sources = move.entry.map(step => art.posesByName[step.pose].source);
      const poses = move.beats.map(([i]) => art.posesByName['hero-mastery-' + key + '-' + i]);
      expect(sources.every(Number.isInteger), key).toBe(true);
      expect(poses.every(p => Number.isInteger(p.slot)), key).toBe(true);
      for (const p of poses.slice(0, 3)) expect(sources, key).not.toContain(p.slot);
      expect(poses.at(-1).slot, key).not.toBe(4);
    }
  });

  it.each(['ironPoint-rip', 'scarfBreak-breach'])('%s uses the painted sword grip and preserves the right-arm zone', kind => {
    const { stage, hero, draw } = stageFor('hero');
    stage.heroArt = battleArt(stage.heroArt);
    hero.pose = stage.heroArt.masteryMotion[kind].contactPose;
    draw();
    expect(stage.heroArt.posesByName[hero.pose].grip).toEqual([112, 87]);
    expect(stage.heroSockets()[5]).toMatchObject({ x: 99, y: 106 });
    expect(stage.thrustAngle(hero.bladeTrace.tips[0])).toBeCloseTo(0);
  });

  it.each([['sera', 'shieldHold-guard'], ['karna', 'haftBrace-guard'], ['ines', 'shadowStep-guard']])(
    '%s lights the exposed guard on the actual contact frame', (id, kind) => {
      const { stage, hero, draw, sprites } = stageFor(id);
      stage.heroArt = battleArt(stage.heroArt);
      hero.pose = stage.heroArt.masteryMotion[kind].contactPose;
      hero.plant.x = 105;
      stage.floorLight = () => {};
      draw();
      stage.spawnFx({ fx: MASTERY_FX[kind].fx, pose: hero.pose, flourish: 'support', mode: 'guard' }, 0);
      const rim = sprites.filter(s => s.front && s.effect === braceLight);
      expect(rim).toHaveLength(1);
      expect(rim[0].opts).toMatchObject(hero.bladeTrace.tips[hero.bladeTrace.primary]);
      const glow = rim[0];
      glow.follow(glow.opts, .05);
      expect(glow.opts.lifted).toBeUndefined();
      const axis = hero.bladeTrace.primary;
      const start = { ...glow.opts };
      // trackSteel publishes a new trace for each frame. Keep the original
      // impact available to the follower when the recovery drawing arrives.
      hero.bladeTrace = { ...structuredClone(hero.bladeTrace), pose: 'recovery' };
      hero.bladeTrace.tips[axis].x += 7;
      glow.follow(glow.opts, .09);
      glow.follow(glow.opts, .16);
      expect(glow.opts.lifted).toBe(.09);
      expect(glow.opts.x).toBe(start.x + 7);
      hero.bladeTrace.tips[axis].x += 100;
      glow.follow(start, .09);
      expect(start.detached).toBe(true);
      const hidden = { ...glow.opts };
      hero.bladeTrace.hiddenEdge = axis;
      hero.bladeTrace.tips[axis].x = hidden.x;
      glow.follow(hidden, .1);
      expect(hidden.detached).toBe(true);
      const frame = createFrame(100, 100);
      const fx = createFx(braceLight, { ...glow.opts, x: 50, y: 50 });
      fx.update(.16);
      fx.draw(frame);
      expect(frame.color.some(Boolean)).toBe(false);
    }
  );

  it.each(['hero', 'liv', 'karna', 'sera', 'ines'])('%s keeps both ends registered through held frames, travel and hit stop', fighter => {
    const { sprites, stage, hero, draw } = stageFor(fighter);
    const variants = Object.entries(stage.heroArt.masteryMotion).filter(([key]) => key.includes('-'));
    expect(variants).toHaveLength(4);
    for (const [kind, motion] of variants) {
      hero.bladeTrace = null;
      sprites.length = 0;
      const poses = motion.beats.map(([index]) => `hero-mastery-${kind}-${index}`);
      let checked = 0;
      for (const pose of poses) {
        const before = sprites.length;
        hero.pose = pose;
        const previous = hero.bladeTrace;
        draw();
        const active = sprites.slice(before);
        hero.view.x += 3;
        draw();
        draw();
        expect(sprites.length).toBe(before + active.length);
        for (const { effect, opts, follow, front } of active) {
          expect(effect).toBe(bladeRibbon);
          expect(opts.kind).toBe(kind);
          follow(opts, .058);
          const tip = hero.bladeTrace.tips[opts.edge];
          expect([opts.x, opts.y]).toEqual([tip.x, tip.y]);
          expect([opts.x + opts.dx, opts.y + opts.dy]).toEqual([previous.tips[opts.edge].x, previous.tips[opts.edge].y]);
          if (!opts.leading || fighter === 'sera') expect(front).toBe(false);
          if (opts.phase === 'strike') expect(opts.incoming).toBeDefined();
          const original = { ...opts };
          hero.bladeTrace.pose = 'hero-ready';
          hero.bladeTrace.tips[opts.edge] = { x: -100, y: -100 };
          follow(opts, .085);
          expect(opts).toEqual({ ...original, lifted: .085 });
          hero.bladeTrace.pose = pose;
          hero.bladeTrace.tips[opts.edge] = tip;
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(0);
    }
  });

  it.each([0, 1])('skips Ines’ concealed edge %s until it has two visible endpoints', hiddenEdge => {
    const { stage, hero, draw } = stageFor('ines');
    stage.heroArt = { ...stage.heroArt, posesByName: {} };
    for (let i = 0; i < 4; i++) {
      hero.pose = 'test-' + i;
      stage.heroArt.posesByName[hero.pose] = {
        edges: [[55 + i * 8, 60], [93 + i * 8, 90]], phase: 'turn',
        hiddenEdge: i === 1 ? hiddenEdge : undefined,
      };
      draw();
      const trace = hero.bladeTrace;
      if (i === 1) expect(trace.primary).toBe(1 - hiddenEdge);
      if (i === 1 || i === 2) expect(trace.paths.map(p => p.edge)).toEqual([1 - hiddenEdge]);
      if (i === 3) expect(trace.paths.map(p => p.edge)).toEqual([0, 1]);
    }
  });

  it('rotates the straight impact through the painted forehand at the low contact', () => {
    const { stage, hero, sprites } = stageFor('hero');
    const kind = 'ironPoint-rip';
    hero.pose = stage.heroArt.masteryMotion[kind].contactPose;
    stage.heroSockets = MeleeStage.prototype.heroSockets;
    stage.thrustAngle = MeleeStage.prototype.thrustAngle;
    MeleeStage.prototype.trackSteel.call(stage);
    const tip = hero.bladeTrace.tips[0];
    const grip = stage.heroSockets()[5];
    const hand = hero.painted(grip.x, grip.y);
    MeleeStage.prototype.spawnFx.call(stage, { fx: 'pitchBlackPierce', pose: hero.pose }, 0);
    expect(sprites).toHaveLength(2);
    for (const { opts } of sprites) {
      expect(opts.x).toBe(tip.x);
      expect(opts.y).toBe(tip.y);
      expect(opts.angle).toBeCloseTo(Math.atan2(tip.y - hand.y, tip.x - hand.x));
      expect(opts.angle).toBeGreaterThan(.3);
    }
  });

  it.each([
    ['hero', 'scarfBreak-tempo', 1],
    ['sera', 'shieldRush-tempo', 1],
    ['liv', 'hookBind-retreat', -1],
  ])('%s %s leaves light on the moving sole and never flashes in midair', (fighter, kind, sign) => {
    const { stage, hero, sprites, draw } = stageFor(fighter);
    const move = MASTERY_FX[kind].fx;
    hero.pose = stage.heroArt.masteryMotion[kind].contactPose;
    draw();
    const tip = hero.bladeTrace.tips[hero.bladeTrace.primary];
    hero.plant.x = 104;
    MeleeStage.prototype.spawnFx.call(stage, { fx: move + 'Lead', pose: hero.pose }, 0);
    hero.plant.x += sign * 9;
    MeleeStage.prototype.spawnFx.call(stage, { fx: move, pose: hero.pose }, 0);
    expect(sprites).toHaveLength(3);
    expect(sprites.every(s => !s.front)).toBe(true);
    expect(sprites[0]).toMatchObject({ effect: strideWake, opts: { x: 104, y: 222, lead: true } });
    expect(sprites[1]).toMatchObject({ effect: strideWake, opts: { x: hero.plant.x, y: 222, lead: false } });
    expect(sprites[2]).toMatchObject({ effect: masterySweep, opts: { ...tip, move, utility: true } });
    for (const { effect, opts } of sprites.slice(1)) {
      const frame = createFrame(96, 64);
      const fx = createFx(effect, { ...opts, x: 48, y: 32 });
      fx.update(.04);
      fx.draw(frame);
      expect(frame.color.some(Boolean)).toBe(true);
      if (effect === strideWake) {
        expect(frame.light[32 * 96 + 48 + sign * 12]).not.toBe(0);
        expect(frame.light[32 * 96 + 48 - sign * 12]).toBe(0);
      } else {
        expect(frame.light.some(Boolean)).toBe(false);
        expect(frame.color.every((c, i) => !c || Math.abs(i % 96 - 48) <= 22)).toBe(true);
      }
    }
  });

  it.each([
    ['liv', 'hookBind-guard'], ['karna', 'haftBrace-guard'], ['karna', 'haftBrace-tempo'],
    ['sera', 'shieldHold-guard'], ['sera', 'shieldHold-tempo'], ['ines', 'shadowStep-guard'],
  ])('%s %s keeps the guard behind the face without a second flash', (fighter, kind) => {
    const { stage, hero, sprites, draw } = stageFor(fighter);
    hero.pose = stage.heroArt.masteryMotion[kind].contactPose;
    draw();
    MeleeStage.prototype.spawnFx.call(stage, { fx: MASTERY_FX[kind].fx, pose: hero.pose }, 0);
    expect(sprites).toHaveLength(1);
    const { effect, opts, front } = sprites[0];
    expect(front).toBe(false);
    expect(opts).toMatchObject(hero.bladeTrace.tips[hero.bladeTrace.primary]);
    if (fighter !== 'liv') {
      expect(effect).toBe(MASTERY_FX[kind].impact);
      expect(opts.light).toBeLessThan(.3);
    } else {
      const frame = createFrame(64, 64);
      const fx = createFx(effect, { ...opts, x: 32, y: 32 });
      fx.update(.033);
      fx.draw(frame);
      expect(frame.color.some(Boolean)).toBe(true);
      expect(frame.color.every((c, i) => !c || Math.hypot(i % 64 - 32, Math.floor(i / 64) - 32) <= 11)).toBe(true);
    }
  });

  it('keeps all twenty native cuts distinct even with identical input points and a low floor', () => {
    const styles = new Set();
    for (const fighter of ['hero', 'liv', 'karna', 'sera', 'ines']) {
      for (const kind of Object.keys(FIGHTER_ART[fighter].masteryMotion).filter(name => name.includes('-'))) {
        const frame = createFrame(128, 80);
        const fx = createFx(bladeRibbon, {
          x: 104, y: 40, dx: -80, dy: -18, fighter, kind, floor: 44,
          edge: 0, phase: 'strike', incoming: { x: -48, y: 32 }, first: .067,
        });
        fx.update(.067);
        fx.draw(frame);
        expect(frame.color[40 * 128 + 104]).not.toBe(0);
        expect(frame.color[22 * 128 + 24]).not.toBe(0);
        expect(frame.color.subarray(45 * 128).some(Boolean)).toBe(false);
        styles.add(Buffer.from(frame.color.buffer).toString('base64'));
      }
    }
    expect(styles.size).toBe(20);
  });

  it('places one scuff under the new loaded sole, never under the centre or on a held frame', () => {
    const { stage, hero, sprites } = stageFor('liv');
    const step = () => MeleeStage.prototype.trackFoot.call(stage);
    stage.releaseStep = { mode: 'crush', linked: true };
    hero.plant = { x: 105, y: 208, target: 105, phase: 'turn', pose: 'a' };
    step();
    expect(sprites[0]).toMatchObject({ effect: footTurn, opts: { x: 105, y: 208, charged: true } });
    hero.plant = { x: 84, y: 208, target: 84, phase: 'transfer', pose: 'b' };
    step();
    step();
    expect(sprites[1]).toMatchObject({ effect: supportStep, front: false, opts: { x: 84, y: 208, change: -21 } });
    stage.reducedMotion = true;
    hero.plant = { x: 102, y: 208, target: 102, phase: 'transfer', pose: 'c' };
    step();
    expect(sprites).toHaveLength(2);
  });
});
