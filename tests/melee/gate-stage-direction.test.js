import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: class {}, W: 480, H: 270 }));
import { GateStage, doorwayTexture } from '../../src/melee/stage/prologue/gate-stage.js';
import { StoryClock, gateShot } from '../../src/melee/stage/prologue/direction.js';
import { Graphics, Sprite, Texture, TextureSource, Rectangle } from 'pixi.js';

describe('gate doorway rendering', () => {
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
  it.each([[85, 80], [118, 80], [132, 63], [128, 80]])('keeps a %ipx pose inside the window without moving its anchor', (width, x) => {
    const source = new TextureSource({ width: 543, height: 181 });
    const full = new Texture({ source, frame: new Rectangle(15, 0, width, 178) });
    const clipped = doorwayTexture(full, x), { trim } = clipped;
    expect([clipped.orig.width, clipped.orig.height]).toEqual([full.orig.width, full.orig.height]);
    expect(clipped.frame.x).toBeCloseTo(full.frame.x + trim.x);
    expect(clipped.frame.y).toBeCloseTo(full.frame.y + trim.y);
    expect(clipped.source).toBe(full.source);
    expect(x - (trim.x + trim.width - width * .52) * .5).toBeGreaterThanOrEqual(57 - 1e-8);
    expect(x - (trim.x - width * .52) * .5).toBeLessThanOrEqual(105 + 1e-8);
    expect(212 + (trim.y - 178 * 690 / 712) * .5).toBeGreaterThanOrEqual(127 - 1e-8);
    expect(212 + (trim.y + trim.height - 178 * 690 / 712) * .5).toBeLessThanOrEqual(214 + 1e-8);
    clipped.destroy(false); full.destroy(false); source.destroy();
  });
  it('reveals the full pose when the door opens and restores the crop on replay', () => {
    const stage = Object.create(GateStage.prototype);
    const source = new TextureSource({ width: 543, height: 181 });
    const full = new Texture({ source, frame: new Rectangle(407, 0, 128, 178) });
    const clipped = doorwayTexture(full, 80);
    Object.assign(stage, {
      flags: {}, yeon: new Sprite(), npcPose: 'map', npcFrames: { map: full }, npcWindowFrames: { map: clipped },
      door: new Graphics(), hand: new Sprite(), light: new Graphics(),
      cord: new Graphics(), props: new Graphics(), details: new Graphics(),
      archer: { x: 390, y: 214, sprite: new Sprite() },
      openAmount: 0, waterAmount: 0, returnAmount: 0, realT: 0,
    });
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
    for (const item of [stage.yeon, stage.door, stage.hand, stage.light, stage.cord, stage.props, stage.details, stage.archer.sprite]) item.destroy();
    clipped.destroy(false); full.destroy(false); source.destroy();
  });
});

describe('gate camera on interrupted presentation', () => {
  it.each([false, true])('returns from the visible finisher position and clears its offset (skip=%s)', (silent) => {
    const stage = Object.create(GateStage.prototype);
    Object.assign(stage, { actorT: 12, flags: {}, renderSet: vi.fn(), hero: { x: 264, view: { scale: { x: 1 } }, hold: { dx: 137, dy: -3 }, tweens: [], offset: () => ({ dx: 137, dy: -3 }), setPose: vi.fn() } });
    stage.storyCue({ type: 'heroReturn', value: true }, silent);
    expect(stage.hero.hold).toEqual({ dx: 0, dy: 0 });
    if (silent) {
      expect(stage.hero.x).toBe(160);
      expect(stage.hero.setPose).toHaveBeenCalledWith('hero-ready', 12);
    } else {
      expect(stage.heroTravel.from).toBe(401);
      expect(stage.hero.x).toBe(401);
      stage.settleStory();
    }
    expect(stage.hero.x).toBe(160);
    expect(stage.hero.view.scale.x).toBe(-1);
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
      camera: { cur: { x: 80, y: 170, z: 1 } }, flags: {},
      sound: { play: vi.fn() }, archer: { x: 390, y: 214, setPose: vi.fn() },
      hero: { setPose: vi.fn(), show: vi.fn() }, renderSet: vi.fn(),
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
