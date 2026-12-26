import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: class {}, POS: { far: { hero: 118 }, mid: { archer: 316 } }, W: 480, H: 270 }));
import { GateStage, doorwayTexture } from '../../src/melee/stage/prologue/gate-stage.js';
import { ARCHER_ART } from '../../src/melee/art/assets.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { StoryClock, WARNING, gateShot, releasedArcher, releasesCord } from '../../src/melee/stage/prologue/direction.js';
import { Container, Graphics, Sprite, Texture, TextureSource, Rectangle } from 'pixi.js';
import atlas from '../../assets/melee/prologue/yeon-exit.json';
import { YEON_OUTSIDE } from '../../src/melee/stage/prologue/yeon-motion.js';

import { gateMetal } from '../../src/melee/stage/prologue/fasteners.js';

function stageFixture() {
  const stage = Object.create(GateStage.prototype);
  const source = new TextureSource({ width: 512, height: 512 });
  const detail = new Texture({ source, frame: new Rectangle(0, 0, 120, 100) });
  const metal = gateMetal(source, detail);
  const frames = Object.fromEntries(Object.entries(atlas.frames).map(([key, data]) => [key, new Texture({ source, frame: new Rectangle(...data.frame) })]));
  const world = new Container(), npcLayer = new Container(), yeon = new Sprite(), npcShadow = new Graphics(), heroView = new Container();
  npcLayer.addChild(npcShadow, yeon); world.addChild(npcLayer, heroView);
  Object.assign(stage, {
    flags: {}, world, metal, npcLayer, yeon, npcShadow, npcPose: 'map', npcFrames: frames,
    npcWindowFrames: Object.fromEntries(Object.entries(frames).map(([name, tex]) => [name, doorwayTexture(tex, 78, atlas.frames[name].facing)])),
    door: new Container(), doorFace: metal.doorFace, doorBrace: metal.doorBrace, doorArrow: metal.embedded, wall: new Graphics(), light: new Graphics(),
    cordBack: new Graphics(), details: new Graphics(),
    archer: { x: 390, y: 214, sprite: new Sprite(), setPose: vi.fn(),
      world(x,y) { return { x: this.x + x - 80, y: this.y + y - 144 }; } },
    archerPoint: vi.fn(() => ({ x: 330, y: 124 })),
    hero: { x: 264, view: heroView, hold: { dx: 137, dy: 0 }, tweens: [], offset: () => ({ dx: 137, dy: 0 }), setPose: vi.fn() },
    camera: { cur: { x: 210, y: 170, z: 1 } }, sound: { play: vi.fn() },
    openAmount: 0, waterAmount: 0, returnAmount: 0, realT: 0, actorT: 0, npcTime: 0, cutTime: 0,
  });
  stage.door.addChild(stage.doorFace, stage.doorBrace, stage.doorArrow);
  stage.cleanup = () => {
    world.destroy({ children: true });
    for (const item of [stage.door, stage.wall, stage.light, stage.cordBack, ...metal.front, ...metal.back, metal.stone, metal.wrap, stage.details, stage.archer.sprite]) item.destroy({ children: true });
    for (const tex of [...Object.values(stage.npcFrames), ...Object.values(stage.npcWindowFrames)]) tex.destroy(false);
    detail.destroy(false);
    metal.release();
    source.destroy();
  };
  return stage;
}

describe('gate doorway rendering', () => {
  it.each(['warning', 'ankle'])('shows a single bell when the camera follows the rope in %s', (shot) => {
    const stage = stageFixture();
    stage.storyMode = true;
    const { nearBell, bell, clapper } = stage.metal;
    const centres = gateShot(shot).events.filter(cue => cue.type === 'camera');
    centres.forEach((cue, i) => {
      stage.storyCue(cue, true);
      stage.renderSet(0);
      expect(nearBell.visible).toBe(i === 1);
      expect(bell.visible).toBe(!nearBell.visible);
      expect(clapper.visible).toBe(bell.visible);
      expect(nearBell.position.x).toBe(bell.position.x);
      expect(nearBell.position.y).toBe(bell.position.y);
    });
    stage.cleanup();
  });
  it.each([[276, 273], [390, 530], [1280, 429]])('follows ankle, yoke, archer continuously at %d×%d', (w, h) => {
    const stage = stageFixture();
    Object.assign(stage, { storyMode: true, activeShot: 'ankle', storyFrame: { w, h }, fitScale: Math.max(w/480, h/270) });
    const clock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    clock.start(gateShot('ankle'));
    const zooms = [];
    for (let i = 0; i < 260; i++) {
      clock.advance(.01);
      stage.updateCamera(.01);
      zooms.push(stage.world.scale.x);
    }
    expect(zooms[84]).toBeCloseTo(2.4); // shackle at 0.85 s
    expect(zooms[160]).toBeCloseTo(2.6);
    expect(zooms[259]).toBeCloseTo(Math.min(1.1, w / stage.fitScale / (w / stage.fitScale >= 306 ? 306 : 189), h / stage.fitScale / 151));
    expect(Math.max(...zooms.slice(1).map((z,i) => Math.abs(z - zooms[i])))).toBeLessThan(.04);
    stage.cleanup();
  });
  it('unhooks the cord on a successful sweep even when the lesson leaves HP, never on a rejected plan', () => {
    const pass = { last: true, passed: true };
    const hit = { type: 'fx', at: 'technique', kind: 'hookReap' };
    expect(releasesCord(pass, hit)).toBe(true);
    expect(releasesCord(pass, { type: 'hp', enemy: 0 })).toBe(true);
    expect(releasesCord({ ...pass, passed: false }, hit)).toBe(false);
    expect(releasesCord({ ...pass, last: false }, hit)).toBe(false);
    expect(releasesCord(pass, { ...hit, kind: 'landDust' })).toBe(false);
    expect(releasesCord(pass, { type: 'hp', enemy: 40 })).toBe(false);
  });
  it.each([true, false])('lets a living archer take one free step and rest on a knee (skip=%s)', skip => {
    const stage = stageFixture();
    stage.enemyArt = releasedArcher(ARCHER_ART);
    const clock = new ClipClock(stage.enemyArt);
    Object.assign(stage.archer, { x: 250, clock, offset: () => ({ dx: 0 }), apply: vi.fn(),
      setPose: (id, t) => clock.set(id, t) });
    Object.defineProperty(stage.archer, 'pose', { get: () => clock.pose });
    stage.archer.show = vi.fn();
    stage.restArcher();
    expect(clock.pose).toBe('gate-slack');
    if (skip) {
      clock.settle(0); stage.settleStory();
    } else {
      stage.moveArcher(.1); expect(stage.archer.x).toBeGreaterThan(250);
      stage.moveArcher(.7); clock.tick(.8); clock.tick(2);
    }
    expect(stage.slackStep).toBeNull();
    expect(stage.archer.x).toBe(316);
    expect(clock.cur).toMatchObject({ row: 'defeat', i: 3 });
    expect(ARCHER_ART.known('gate-slack')).toBe(false);
    expect(ARCHER_ART.clip('archer-down').frames.at(-1).i).toBe(5);
    stage.cleanup();
  });
  it('does not replace the sword finisher’s fall with the nonlethal withdrawal', () => {
    const stage = stageFixture();
    stage.archer.pose = 'archer-down'; stage.restArcher();
    expect(stage.archer.setPose).not.toHaveBeenCalled();
    stage.cleanup();
  });
  it('lets the iron follow the boot only until the cord is severed', () => {
    const stage = stageFixture();
    stage.archer.cur = { row: 'heavy', i: 2 };
    stage.renderSet(0);
    const { cuff, wrap, water } = stage.metal;
    expect([cuff.x, cuff.y]).toEqual([359, 203]);
    expect(stage.boundAt).toEqual([351, 204]);
    expect(water.visible).toBe(true);
    stage.archer.x = 400;
    stage.flags.secured = true;
    stage.renderSet(.05);
    expect(wrap.visible).toBe(true);
    expect(stage.boundAt).toEqual([361, 204]);
    stage.flags.cut = true;
    stage.flags.open = true;
    stage.archer.x = 410;
    stage.renderSet(.05);
    expect(stage.boundAt).toEqual([361, 204]);
    expect(cuff.visible).toBe(false);
    expect(water.visible).toBe(false);
    stage.cleanup();
  });
  it('keeps empty additive sheets out of the scene while retaining authored hit light', () => {
    const stage = Object.create(GateStage.prototype);
    const layer = (live, pixels) => ({ live, frame: { light: new Uint32Array(pixels) }, lightSprite: { visible: true } });
    Object.assign(stage, { fxBack: layer(0, [0]), fx: layer(1, [0xff000000]), screenFx: layer(1, [0, 0x00abce]), impactFx: layer(1, [0xffffff]) });
    stage.updateStoryLights();
    expect(stage.fxBack.lightSprite.visible).toBe(false);
    expect(stage.fx.lightSprite.visible).toBe(false);
    expect(stage.screenFx.lightSprite.visible).toBe(true);
    expect(stage.impactFx.lightSprite.visible).toBe(true);
    stage.glowEnabled = false; stage.updateStoryLights();
    expect(stage.screenFx.lightSprite.visible).toBe(false);
    expect(stage.impactFx.lightSprite.visible).toBe(false);
  });
  it.each([1, -1])('clips either authored facing to the same physical doorway (facing=%s)', (facing) => {
    const source = new TextureSource({ width: 512, height: 512 });
    const full = new Texture({ source, frame: new Rectangle(128, 256, 128, 128) });
    const clipped = doorwayTexture(full, 78, facing), { trim } = clipped;
    expect([clipped.orig.width, clipped.orig.height]).toEqual([full.orig.width, full.orig.height]);
    expect(clipped.frame.x).toBeCloseTo(full.frame.x + trim.x);
    expect(clipped.frame.y).toBeCloseTo(full.frame.y + trim.y);
    expect(clipped.source).toBe(full.source);
    const ends = [trim.x, trim.x + trim.width].map((u) => 78 + (u - 64) * .78 * facing);
    expect(Math.min(...ends)).toBeCloseTo(57);
    expect(Math.max(...ends)).toBeCloseTo(105);
    expect(212 + (trim.y - 118) * .78).toBeCloseTo(121);
    expect(212 + (trim.y + trim.height - 118) * .78).toBeCloseTo(214);
    clipped.destroy(false); full.destroy(false); source.destroy();
  });
  it('reveals the full pose when the door opens and restores the crop on replay', () => {
    const stage = stageFixture(), full = stage.npcFrames.map, clipped = stage.npcWindowFrames.map;
    stage.renderSet(0);
    expect(stage.yeon.texture).toBe(clipped);
    expect(stage.yeon.mask).toBeUndefined();

    stage.flags.open = true;
    stage.renderSet(0);
    expect(stage.yeon.mask).toBeUndefined();
    expect(stage.yeon.texture).toBe(full);

    stage.flags.open = false;
    stage.renderSet(0);
    expect(stage.yeon.texture).toBe(clipped);
    expect(stage.yeon.mask).toBeUndefined();
    stage.cleanup();
  });
  it('moves the embedded arrow with the door leaf and removes the released brace', () => {
    const stage = stageFixture(); stage.drawHouse();
    Object.assign(stage.flags, { arrowLanded: true, braced: true });
    stage.renderSet(0);
    expect(stage.doorBrace.visible).toBe(true);
    stage.flags.open = true; stage.renderSet(1);
    expect(stage.doorArrow.parent).toBe(stage.door);
    expect(stage.door.scale.x).toBeLessThan(.2);
    expect(stage.doorBrace.visible).toBe(false);
    stage.cleanup();
  });
  it('shows the embedded arrow only after flight, including skip during flight', () => {
    const stage = stageFixture();
    stage.drawHouse();
    stage.storyClock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const clock = stage.storyClock;
    clock.start(gateShot('warning'));
    clock.advance(WARNING.loose);
    stage.renderSet(.5); // The update that crosses the cue cannot spend its dt twice.
    expect([stage.metal.flight.x,stage.metal.flight.y]).toEqual([330,124]);
    expect(stage.archerPoint).toHaveBeenCalledWith('release');
    expect(stage.warningFlight).toMatchObject({ x: 330, y: 124 });
    clock.advance(.14); stage.renderSet(.14);
    expect(Math.abs(stage.metal.flight.x - 210.5)).toBeLessThanOrEqual(.5);
    expect(stage.doorArrow.visible).toBe(false);
    expect(stage.sound.play).not.toHaveBeenCalledWith('woodHit');
    expect(stage.metal.flight.visible).toBe(true);
    expect(stage.metal.flight.texture).toBe(stage.doorArrow.texture);
    clock.advance(.141); stage.renderSet(.141);
    expect(stage.sound.play).toHaveBeenCalledWith('woodHit');
    expect(stage.metal.flight.visible).toBe(false);
    expect(stage.metal.flight.x).toBe(stage.doorArrow.x + stage.door.x);
    expect(stage.metal.flight.y).toBe(stage.doorArrow.y + stage.door.y);
    expect(stage.doorArrow.visible).toBe(true);
    clock.start(gateShot('warning')); clock.advance(2.35);
    clock.skip(); stage.settleStory();
    expect(stage.flags.arrowLanded).toBe(true);
    expect(stage.warningFlight).toBeNull();
    stage.cleanup();
  });
  it('returns from the close-up to a single landed arrow when skipping before impact', async () => {
    const stage = stageFixture();
    stage.drawHouse();
    Object.assign(stage, {
      storyMode: true, activeShot: 'warning', storyFrame: { w: 320, h: 489 },
      fitScale: 489 / 270, reaction: { draw: vi.fn() },
    });
    const clock = stage.storyClock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const done = clock.start(gateShot('warning'));
    clock.advance(2.5);
    stage.renderSet(.93);
    expect(stage.reaction.draw.mock.lastCall[0]).toMatchObject({ chips: null });
    expect(stage.metal.flight.visible).toBe(false);
    expect(stage.doorArrow.visible).toBe(false);
    clock.skip();
    stage.settleStory();
    await expect(done).resolves.toBe(true);
    expect(stage.sound.play).not.toHaveBeenCalledWith('woodHit');
    expect(stage.reaction.draw).toHaveBeenLastCalledWith(null);
    expect(stage.metal.flight.visible).toBe(false);
    expect(stage.doorArrow.visible).toBe(true);
    stage.cleanup();
  });
  it.each(['water', 'knock'])('natural and skipped %s exits reach the same outside pose without losing the authored steps', async (response) => {
    const natural = stageFixture(), skipped = stageFixture(), textures = new Set();
    for (const stage of [natural, skipped]) stage.storyClock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const shot = gateShot(`reunion-${response}`), done = natural.storyClock.start(shot);
    for (let t = 0; t <= shot.duration + .05; t += .05) {
      natural.storyClock.advance(.05); natural.renderSet(.05);
      if (natural.npcExit) textures.add(natural.yeon.texture);
    }
    await done; natural.settleStory();
    const fast = skipped.storyClock.start(shot); skipped.storyClock.skip(); skipped.settleStory(); await fast;
    expect(textures.size).toBeGreaterThanOrEqual(4);
    for (const stage of [natural, skipped]) {
      expect([stage.yeon.x, stage.yeon.y, stage.yeon.scale.y]).toEqual([YEON_OUTSIDE.x, YEON_OUTSIDE.y, YEON_OUTSIDE.scale]);
      expect(stage.npcOutside).toBe(true);
      expect(stage.npcLayer.parent).toBe(stage.world);
      expect(stage.world.getChildIndex(stage.npcLayer)).toBeLessThan(stage.world.getChildIndex(stage.hero.view));
    }
    expect(skipped.yeon.texture.frame).toEqual(natural.yeon.texture.frame);
    natural.cleanup(); skipped.cleanup();
  });
});

describe('gate camera on interrupted presentation', () => {
  it.each([false, true])('keeps the offered map clear of Sera\'s shield after reunion (skip=%s)', (silent) => {
    const stage = stageFixture(); stage.heroArt = { id: 'sera' };
    stage.storyCue({ type: 'heroReturn', value: true }, silent); stage.settleStory();
    // The shield's authored left edge is 48px left of the actor; the map ends near x171.
    expect(stage.hero.x - 48).toBeGreaterThan(171);
    expect(stage.hero.x + 55).toBeLessThan(278);
    stage.cleanup();
  });
  it.each(['face', 'signal-water', 'signal-knock'])('%s returns to the engine battle mark before the fight', async (id) => {
    const stage = stageFixture();
    stage.storyClock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const done = stage.storyClock.start(gateShot(id)); stage.storyClock.skip(); stage.settleStory(); await done;
    if (id !== 'face') expect(stage.hero.x).toBe(172); // 연과 마주 보며 듣는다
    stage.takeBattleMark();
    expect(stage.hero.x).toBe(118);
    expect(stage.hero.view.scale.x).toBe(1);
    expect(stage.hero.setPose).toHaveBeenLastCalledWith('hero-ready', 0);
    stage.cleanup();
  });
  it.each([false, true])('returns from the visible finisher position and clears its offset (skip=%s)', (silent) => {
    const stage = Object.create(GateStage.prototype);
    Object.assign(stage, { actorT: 12, flags: {}, renderSet: vi.fn(), hero: { x: 264, view: { scale: { x: 1 } }, hold: { dx: 137, dy: -3 }, tweens: [], offset: () => ({ dx: 137, dy: -3 }), setPose: vi.fn() } });
    stage.storyCue({ type: 'heroReturn', value: true }, silent);
    expect(stage.hero.hold).toEqual({ dx: 0, dy: 0 });
    if (silent) {
      expect(stage.hero.x).toBe(207);
      expect(stage.hero.setPose).toHaveBeenCalledWith('hero-rest', 12);
    } else {
      expect(stage.heroTravel.from).toBe(401);
      expect(stage.hero.x).toBe(401);
      stage.settleStory();
    }
    expect(stage.hero.x).toBe(207);
    expect(stage.hero.view.scale.x).toBe(-1);
  });
  it('turns the camera to whoever is speaking, and leaves it alone when they are already in view', async () => {
    const make = (reducedMotion) => {
      const stage = Object.create(GateStage.prototype);
      Object.assign(stage, { app: { screen: { width: 390, height: 600 }, render: vi.fn() }, storyMode: true, storyClock: { active: null }, storyFrame: { w: 390, h: 540 }, fitScale: 2, reducedMotion, activeShot: 'cooperate',
        flags: {}, renderSet: vi.fn(), camera: { cur: { x: 219, y: 205, z: 1.6 } }, hero: { x: 200 }, archer: { x: 250 }, yeon: { x: 82 },
        world: { scale: { x: 1.6, set(v) { this.x = v; } }, position: { x: 240 - 219 * 1.6, set(x) { this.x = x; } } } });
      return stage;
    };
    const stage = make(false);
    expect(stage.lookAt('archer')).toBeNull();
    const arrived = stage.lookAt('yeon');
    stage.updateCamera(.2); stage.updateCamera(.4);
    await arrived;
    expect(stage.camera.cur.x).toBe(82);
    const still = make(true);
    expect(still.lookAt('yeon')).toBeNull();
    expect(still.camera.cur.x).toBe(82);
    expect(still.app.render).toHaveBeenCalled();
  });
  it('settles a pose already started at time zero when skipping', () => {
    const stage = Object.create(GateStage.prototype);
    const actor = () => ({ show: vi.fn(), clock: { settle: vi.fn(() => 'held-frame') } });
    Object.assign(stage, { hero: actor(), archer: actor(), actorT: .2, storyClock: { skip: vi.fn() }, settleStory: vi.fn() });
    stage.skipStory();
    expect(stage.hero.clock.settle).toHaveBeenCalledWith(.2);
    expect(stage.archer.show).toHaveBeenCalledWith('held-frame');
  });
  it.each(['warning', 'ankle'])('%s skip finishes at the last shot, not the interrupted tween', async (id) => {
    const stage = Object.create(GateStage.prototype);
    Object.assign(stage, {
      camera: { cur: { x: 80, y: 170, z: 1 } }, world: { scale: { x: 1 } }, flags: {},
      sound: { play: vi.fn() }, archer: { x: 390, y: 214, setPose: vi.fn() },
      hero: { setPose: vi.fn(), show: vi.fn(), clock: { settle: vi.fn() }, view: { scale: { x: 1 } } }, renderSet: vi.fn(),
    });
    const clock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const shot = gateShot(id), done = clock.start(shot);
    clock.advance(.2);
    expect(stage.storyCamera).not.toBeNull();
    clock.skip(); stage.settleStory();
    await expect(done).resolves.toBe(true);
    expect(stage.camera.cur).toEqual(shot.events.filter((e) => e.type === 'camera').at(-1).value);
    expect(stage.storyCamera).toBeNull();
  });
});
